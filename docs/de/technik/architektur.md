# Architektur

[English](../../en/engineering/architecture.md) | [Deutsch](architektur.md)

ainalyxr ist ein pnpm-Monorepo in TypeScript mit vier Paketen. Fachregeln,
Host-Adapter und Oberfläche bleiben getrennt. So kann der Kern später eine zweite
Hülle bedienen (etwa ein IDE-Plugin, das nur an eine Stelle springt) oder einen
Teamserver.

```text
packages/core     Fachlogik: kein Dateisystem, kein Netz, keine Oberfläche
apps/service      liest Projekte, speichert Ergebnisse, startet Modell-Clients
apps/ui           Angular-Oberfläche mit schreibgeschütztem Monaco-Viewer
apps/desktop      Electron-Hülle um Dienst und Oberfläche
```

## packages/core

Reine Funktionen über übergebene Daten. Der Kern berührt nie die Platte.

| Modul | Aufgabe |
| --- | --- |
| `scope.ts`, `plan.ts` | welche Dateien zum Umfang gehören, die Ordnerregel, der Plan der Sichtung |
| `facts.ts` | Fakten ohne KI: Imports per regulärem Ausdruck, Wirkungen nach außen über feste Namenslisten |
| `tools.ts` | Analysewerkzeuge (Ghidra, REA) und vermutlich fremde Projekte an festen Merkmalen erkennen |
| `estimate.ts`, `models.ts` | Token-Schätzungen je Anbieter und Material, Grenzen der Modelle |
| `prompts.ts`, `triage.ts`, `fixes.ts`, `templates.ts` | die festen Prompts und dieselben Prompts mit Platzhaltern für die Anzeige |
| `answers.ts`, `strict.ts` | formale Prüfung der Antworten: Form, Fundstellen, Zitate. Ganz oder gar nicht |
| `layers.ts` | die behaupteten Schichten des Lagebilds gegen die gelesenen Imports gehalten |
| `classification.ts` | S1–S13, die 41 festen Punkte, Pflichtregeln |
| `review.ts` | Urteile, Befunde, Unauffälliges, Freigaberegel, veraltete Ergebnisse |
| `statements.ts`, `sorting.ts` | welche Markdown-Dateien im Wurzelordner den Bau steuern, die Vorgabe in Anforderungen zerlegt, Annahme, GD-Punkte |
| `frame.ts`, `environment.ts`, `picture.ts` | Rahmen, Zielumgebungs-Kataloge, Abgleich mit Bild und Wegen |
| `notes.ts`, `progress.ts`, `quota.ts` | Notizen, Auswertung des Fortschritts, Kontingent |
| `groups.ts` | Prüfpunkte in Gruppen von Quelldateien: Teile der Sichtung, zwischen ganzen Dateien geteilt, mit Schätzung je Gruppe (Entscheidung 90) |
| `runs.ts` | die Grenze eines Laufs, ob ein Aufruf noch hinausgeht, angehaltene Läufe (Entscheidung 89) |
| `followups.ts` | Rückfragen zu einem Kommentar oder einem Befund: die gefragte Stelle, was mitgeht, der Prompt, die Antwort ganz gelesen, veraltet und früher (Entscheidung 91) |
| `i18n.ts`, `texts/de`, `texts/en` | alle Texte und Prompts, typisiert durch die deutsche Quelle |

## Gemeinsame Schnittstellentypen

[review-contract.ts](../../../packages/core/src/review-contract.ts) beschreibt
Prüfstände, Befunde, Folgeprüfungen, Vergleiche und die zugehörigen Anfragen.
Wo der Kern eine Ansicht berechnet, ergibt sich ihr Typ aus der Rückgabe der
Funktion. So enthält der Verlauf die Kurzfassung eines Prüfstands. Das vollständige
Manifest bleibt im Dienst.
[call-contract.ts](../../../packages/core/src/call-contract.ts) beschreibt Aufträge,
Fortschritt, angehaltene Läufe sowie die Aufruf- und Verbrauchsdaten im Bericht.

Die laufende Übersicht ergänzt die Projektdaten um die Sprache der Oberfläche,
die Sprachbindung und Aufträge anderer Projekte. Der Bericht bleibt auf das
geprüfte Projekt beschränkt. Für ältere Dienste kann die Oberfläche fehlende
Verlaufsdaten verarbeiten. Sie importiert die Typen in `api.ts` mit `import type`.
Dadurch gelangt kein ausführbarer Code des Kerns in die Oberfläche. Der Dienst
prüft eingehende Daten weiterhin zur Laufzeit.

## apps/service

Node.js, keine Laufzeitabhängigkeiten außer dem Kern.

- `application.ts` ist die eine Funktion, die beide Hosts aufrufen. Sie vertraut
  nichts, was sie bekommt. Wer sie aufrufen darf, ist Sache des Hosts.
- `project.ts` hält den Stand eines geöffneten Projekts und verbindet die
  Fachmodule. Beide Hosts verwenden dieselben Methoden von `Project`.
- [project-session.ts](../../../apps/service/src/project-session.ts) bereitet
  die Projektöffnung mit Inventar, Dateiinhalten und früherer Sprache vor.
  Erst nach erfolgreichem Aufbau der Übersicht wechselt der Dienst das Projekt.
- [project-settings.ts](../../../apps/service/src/project-settings.ts) prüft
  `project.json` beim Öffnen und vor jeder Änderung. Die Oberfläche gibt den
  Vergleichswert des angezeigten Felds mit. Unter der Projektsperre vergleicht
  der Dienst ihn mit der Ansicht und den aktuellen Daten. Änderungen anderer
  Felder bleiben erhalten. Bei neu erkannten Werkzeugen zählen auch die bereits
  behandelten Pfade. Vor dem Anlegen eines Zielkatalogs prüft der Dienst die
  bisherige Wahl der Zielumgebung.
- [project-notes.ts](../../../apps/service/src/project-notes.ts) prüft Projekt
  und Fassung der Notiz. Der Vergleichswert umfasst Text, Anker, Kennung und
  Zeitangaben. Er entsteht beim Lesen und ändert das Speicherformat nicht.
- [project-visit.ts](../../../apps/service/src/project-visit.ts) vergleicht und
  ersetzt `besuch.json` unter derselben Projektsperre. Die Projektliste erhält
  denselben Zeitpunkt in `opened.json`. Beide Dateien werden einzeln atomar
  ersetzt. Fehler erscheinen getrennt auf der Seite „Stand“ (104).
- [project-review-context.ts](../../../apps/service/src/project-review-context.ts)
  berechnet aus Dateiauswahl, Lagebild, Einstufung, Zielkatalog und Vorgaben
  die Prüfgrundlage für Übersicht, Fragen, Urteile und Prüfstände. Der Aufbau
  der Übersicht übergibt die bereits gelesene Teileinteilung für die Prüfgruppen.
  Der Vergleichswert berücksichtigt die wirksame GD0-Auswahl, die angenommenen
  Aussagen und den Prüfmaßstab. Unabhängige Entwurfsänderungen lassen ihn gleich.
  Beim Schreiben liest der Dienst GD0 unter der Journalsperre neu.
- [project-summary.ts](../../../apps/service/src/project-summary.ts) baut Übersicht
  und Bericht aus denselben Daten auf. Es vergleicht vor und nach dem Lesen die
  Dateikennungen und Änderungszeiten der vom Dienst atomar ersetzten Ergebnisse.
  Bei Dateikommentaren und Teilantworten zählt das jeweilige Verzeichnis.
  Der Dienst prüft den gewählten Zielkatalog zusätzlich über seinen Inhaltshash.
  Erst zur abschließenden Kontrolle belegt er die Projektsperre. Fortschritt,
  Verbrauch und verfügbare Kontingente bleiben Momentaufnahmen.
  Bei einer Änderung wiederholt der Dienst den Lesevorgang einmal (103).
  `rebuiltFrom` enthält Projekt, Revision und Prüfgrundlage des ersten Versuchs.
  Damit können Dienst und Oberfläche die neue Fassung derselben Anfrage zuordnen.
  Eine vorher veraltete Anfrage bleibt gesperrt. Ein erneut aufgebauter
  Bericht hat `printCheck: null`. Die Ausgabe erfordert einen neuen Auftrag,
  auch wenn etwa eine geänderte Notiz die Journalrevision unverändert lässt (109).
- [project-support.ts](../../../apps/service/src/project-support.ts) bindet Klärungen
  an aktuelle Ziele, Maßstäbe und die gewählte Grundlage. Im Journal bleiben
  frühere Urteile mit ihren Folgen erhalten. [sharing.ts](../../../apps/service/src/sharing.ts)
  bestimmt die Materialarten für die Versandprüfung je Aufruf (110).
- [project-dispatch.ts](../../../apps/service/src/project-dispatch.ts) bindet
  Bestätigungen an Projekt und Material. Es prüft Rahmen, Modellwahl,
  Verbrauchsschätzung und mögliche Geheimnisse. Die Oberfläche gibt den
  Vergleichswert der angezeigten Vorschau zurück. Der Dienst erstellt den Prompt.
- [project-overview-calls.ts](../../../apps/service/src/project-overview-calls.ts)
  bereitet Lagebild, Teile und Zusammenfassung vor. Für die Zusammenfassung
  zählen auch die tatsächlich benutzten Antworten der Teile.
- [project-check-calls.ts](../../../apps/service/src/project-check-calls.ts)
  prüft Punktfragen, Gruppen und Gegenprüfungen. Vor dem Versand vergleicht es
  die vorbereitete Frage mit der aktuellen Frage für denselben Prüfbereich.
  Jede Gruppe wird einzeln geprüft (102). Bei Übereinstimmung gilt für die
  Antwort die Grundlage bei Übergabe. Die ursprüngliche Journalrevision bleibt
  erhalten, damit eine zwischenzeitliche Antwort Vorrang behalten kann.
- `project-jobs.ts` führt einen Auftrag vom Start bis zum Abschluss. Es verwaltet
  Fortschritt, Warteschlange, Abbruch, verworfene Antworten und ausstehende Aufrufe.
  Nach der Wartezeit prüft es Abbruch, Auftrag und Empfänger erneut, bevor
  es Verbrauch reserviert. Nach der Vorbereitung des jeweiligen Clients
  prüft der Dienst Auftrag und Empfänger unter der Projektsperre ein letztes
  Mal und sichert die Projektsprache (105). Er gibt die Sperre vor der
  Promptübergabe frei. Erst ab der Übergabe zählt der Aufruf zum Verbrauch.
- `model-results.ts` beschreibt die abgelegten Ergebnisse und erfasst je Aufruf
  Modell, Verbrauch, Sprache, Promptfassung und freigegebene Fundstellen.
- `project-report.ts` stellt aus den Daten der Übersicht die Aufrufliste, Dateivergleiche,
  Widersprüche und ausgewählten Kommentare zusammen. Es erhält Kommentare ohne
  Quelltext.
- [project-overview.ts](../../../apps/service/src/project-overview.ts) prüft
  Lagebilder und Teilbeschreibungen an den mitgegebenen Dateien. Beim Lesen
  vergleicht es die gespeicherten Hashes mit den geöffneten Dateien. Es zählt
  geänderte Dateien und neu zum Umfang gehörende Dateien getrennt. Übersicht
  und Einstufung verwenden dieselben Zahlen.
- [project-synthesis.ts](../../../apps/service/src/project-synthesis.ts) berechnet
  die Größe der Teilbeschreibungen für Vorschau und Aufruf. Es bindet alle Stufen
  an die freigegebene Auswahl und die Modellgrenzen. Erst wenn jede Gruppe
  ein geprüftes Ergebnis hat, kann die nächste Stufe beginnen.
- [project-classification.ts](../../../apps/service/src/project-classification.ts)
  verbindet die gelesenen Fakten, die Aussagen des Lagebilds und den gewählten
  Rahmen. Der Kern leitet die Vorschläge und Prüfpunkte ab. Bei Änderungen
  liest der Dienst Lagebild und Einstufung unter der Projektsperre neu und
  ersetzt die Einstufungsdatei erst nach erfolgreicher Prüfung. Auch die
  Veröffentlichung eines Lagebilds verwendet diese Sperre.
- [project-comments.ts](../../../apps/service/src/project-comments.ts) ermittelt
  den Kontext des Dateikommentars und prüft die Verankerung im Text. Dateiansicht,
  Hinweisübernahme und Bericht verwenden dieselbe Kommentarfassung. Die Übersicht
  liest nur fertig veröffentlichte Kommentare unter dem zum Dateipfad passenden
  Namen. Für den Bericht bleiben nur die angeforderten Antworten im Speicher.
- [project-followups.ts](../../../apps/service/src/project-followups.ts) stellt
  Aussage, Frage, Verlauf und Dateien zusammen. Bei Dateikommentaren und Rückfragen
  vergleicht der Dienst vor dem Start die bestätigte Vorschau mit den aktuellen
  Eingaben. `project-jobs.ts` reserviert die Stelle vor dem Lesen des Verlaufs
  prozessübergreifend. Zum Anfügen der Antwort an `rueckfragen.json` nimmt
  der Dienst die Schreibsperre des Projekts erneut.
- [project-contradictions.ts](../../../apps/service/src/project-contradictions.ts)
  prüft die Widersprüche des Lagebilds und ihre Markierungen für die App, den
  Bericht und die Auswahl der Arbeitsanweisungen. Eine Änderung vergleicht den
  angezeigten Widerspruch, die zugehörigen Dateihashes und die frühere Markierung
  unter der Projektsperre. Unabhängige Änderungen können so nebeneinander bestehen.
  Eine unlesbare Markierungsdatei stoppt auch die Berichtserstellung.
- [project-fixes.ts](../../../apps/service/src/project-fixes.ts) stellt Vorschau
  und Auftrag aus denselben Widersprüchen und Textauszügen zusammen. Die Antwort
  behält ihre W-Nummern. Beim Lesen prüft der Dienst Lagebild, Dateien und den
  Vergleichswert der mitgesendeten Vorgaben einschließlich GD0-Auswahlhinweis.
  Vor dem Kopieren liest die App die Freigabe für die einzelne Anweisung erneut.
- [project-scope.ts](../../../apps/service/src/project-scope.ts) bestimmt aus
  Dateibestand, Ordnerregeln, Analysewerkzeugen und GD0 die wirksame Auswahl.
  Die Sichtung braucht die Projektstruktur vor der Planung. Ausgeschlossene
  Werkzeuge werden nur als solche benannt. Für die Dokumentation gelten
  eigene Ausschlüsse (88).
- [project-facts.ts](../../../apps/service/src/project-facts.ts) wertet diese
  Auswahl lokal aus. Importbeziehungen, Wirkungen, Prüfsignale, Test- und
  Paketdaten sowie die Verzeichnisse für Dateikommentare entstehen zusammen.
  Ein Wechsel der Auswahl ersetzt den gesamten Satz lokaler Fakten.
- [project-triage.ts](../../../apps/service/src/project-triage.ts) bereitet
  Sichtung und Teilanfragen vor, prüft Antworten vor dem Speichern und vergleicht
  den Plan mit dem aktuell verfügbaren Material. Die Bestätigung bindet auch
  das Projekt und den Umfang. Die Gültigkeit richtet sich weiter nach dem
  tatsächlich gesendeten Material (93).
- [project-guidance.ts](../../../apps/service/src/project-guidance.ts) liest
  `vorgabe.json` für die Übersicht einmal ein. Dateiauswahl, Auswahlhinweis,
  lokale Auswertung und GD-Punkte beziehen sich auf diesen Stand. Einordnung
  und Zerlegung verwenden für Vorschau und Versand dieselbe Aufbereitung.
  Beim Speichern liest der Dienst unter der Projektsperre erneut, prüft den
  betroffenen Stand und ersetzt die Datei atomar. Während die KI antwortet,
  bleibt die Sperre frei.
- `project-files.ts` liest die Projektdateien beim Öffnen und vergleicht dieselben
  Pfade, Dateihashes und Leselücken vor dem Speichern. Es greift über `git.ts` auf
  das Git des Projekts zu. Beim Vergleich bleiben die geöffneten Texte unverändert.
- `review-questions.ts` bereitet Einzel-, Gruppen- und Dokumentationsfragen vor.
  `challenge.ts` bereitet eine Gegenprüfung vor. Beide halten die Startrevision und
  den Durchgang fest. Sie können selbst kein Modell aufrufen.
- `review-results.ts` prüft die Antwort am gesendeten Text. Unter der Schreibsperre
  von `review-store.ts` prüft es anschließend die aktuelle Grundlage und alle seit
  dem Start hinzugekommenen Revisionen.
- `client.ts` startet den lokalen Claude-Code-Client: keine Werkzeuge, keine
  MCP-Server, keine Einstellungsquellen, ein leerer Arbeitsordner, keine
  gespeicherte Sitzung. Der Prompt enthält geprüften Quelltext und darf nicht in den
  Sitzungsdateien des Clients landen. Und das Modell darf nicht handeln können.
- `codex.ts` und `lmstudio.ts` sind die beiden anderen Anbindungen. `connectors.ts`
  sagt, wohin Aufrufe gehen können, und leitet eine Wahl nie um, deren Anbieter
  weg ist.
- `gate.ts` lässt über alle Projekte hinweg höchstens zwei Aufrufe gleichzeitig
  laufen (Entscheidung 56).
- `git.ts` liest Git mit allen Mechanismen abgeschaltet, die ein Programm des
  Repositorys starten könnten, und ohne `GIT_*`-Variablen aus der Umgebung.
- `store.ts` und `zip.ts` listen, exportieren und löschen die Projektordner von
  ainalyxr.
- `project-storage.ts` stellt die gemeinsame Schreibsperre je Projekt und das
  atomare Ersetzen einer Datei bereit. Prüfverlauf, Verbrauch und angehaltene Läufe
  nutzen dieselbe Sperre wie Export und Löschen. Während ein Modell antwortet,
  bleibt die Sperre frei.
- `usage-log.ts` übernimmt beim ersten Aufruf frühere Ergebnisse und ergänzt
  `verbrauch.json` unter der Sperre. `usage.ts` prüft die Einträge und summiert
  den gemeldeten Verbrauch.
- `project-runs.ts` verwaltet Bestätigungen und angehaltene Läufe. Es liest
  die Grundlage und `laeufe.json` beim Fortsetzen unter derselben Sperre neu.
  Für die Zuordnung und den Kontext speichert es einen Vergleichswert ohne
  Prompt oder Quelltext. So kann nur ein Fenster
  denselben Lauf fortsetzen. Späte Ergebnisse bleiben erhalten, auch wenn der
  Prüfer den Lauf inzwischen aus der Liste entfernt hat.
- `runs.ts` führt einen Lauf, während er läuft: was er verbraucht hat, welche Aufrufe unterwegs sind, und
  dass nach dem ersten zurückgehaltenen Aufruf keiner mehr hinausgeht (Entscheidung 89).
- `main.ts` ist der Web-Host: Er lauscht nur auf `127.0.0.1` und prüft den
  `Host`-Header gegen seine eigenen Namen.

## apps/ui

Die [Urteilshilfe](uebungsmodus-architektur.md#urteilshilfe-im-echten-projekt)
bewahrt Entwürfe im Fenster. Nur der bestätigte Grund gelangt mit dem
Urteil in den bestehenden Schreibweg. Die Durchsicht vor dem Abschluss
ordnet Hinweise aus der aktuellen Prüfung nach ihrer Wirkung. Die
Freigaberegel bleibt im Kern (Entscheidung 116).

Angular, zoneless, Standalone-Komponenten. Logik, die sich ohne Browser testen
lässt, liegt in einfachen `.ts`-Dateien neben den Komponenten (`review.ts`,
`next.ts`, `report.ts`, `split.ts` …) und hat vitest-Tests. Die Texte kommen aus
`i18n/de` und `i18n/en`, typisiert durch die deutsche Datei.

Der Monaco-Editor ist schreibgeschützt eingestellt: keine Befehle zum Speichern,
Vervollständigen oder Bearbeiten. Geprüftes Material und Antworten der Modelle
werden als Text dargestellt, nie als HTML.

## apps/desktop

Electron. Das Fenster (`security.ts`) bekommt kein Node, kein Netz, keine andere
Seite und keine Berechtigung. Es erreicht den Dienst über zwei geprüfte IPC-Kanäle
(`preload.ts`, `contract.ts`). Der Dienst läuft in einem Utility-Prozess
(`host.ts`). So blockiert das Lesen und Hashen eines großen Projekts das Fenster
nicht, und es wird kein Port geöffnet.

## Daten

Alles, was ainalyxr aufbewahrt, liegt unter dem Datenordner (`~/.ainalyxr` oder
`AINALYXR_DATA`):

```text
settings.json             Sprache, Farbschema
quota.json                zuletzt gelesenes Codex-Kontingent
kataloge/                 Zielumgebungs-Kataloge (Dateien des Nutzers)
codex/                    Arbeitsordner für Codex
projects/<Hash des Pfads>/  ein Ordner je geöffnetem Projekt
  project.json, opened.json  Pfad, Sprache und Zustand des Projekts
  besuch.json             zuletzt gespeicherte Dateihashes (81, 104)
  plan.json, classification.json, overview.json, review.json, vorgabe.json …
  historie/objekte/       Unveränderliche Revisionen der Prüfung und Prüfstände
  files/                  an einzelne Dateien gebundene Ergebnisse (Kommentare)
  parts/                  Lagebilder der Teile
  zusammenfassung/        Gruppenzusammenfassungen eines gestuften Lagebilds, nie zurückgelesen
  verworfen/              verworfene Antworten, unverändert abgelegt, nie zurückgelesen
  rueckfragen.json        Rückfragen mit ihren Antworten (91)
  verbrauch.json          Verbrauch je Aufruf
```

Dateinamen und gespeicherte Schlüssel sind deutsch und bleiben es in jeder Sprache.
Jedes Ergebnis ist an den SHA-256 der Dateien gebunden, auf denen es beruht. Eine
geänderte Datei macht es veraltet. Nichts wird zurückgesetzt oder übernommen.

Auf Linux leitet [project-origin.ts](../../../apps/service/src/project-origin.ts)
neue Kennungen aus `linux`, einem Nullbyte und dem von Node absolut
aufgelösten Pfad in exakter Schreibweise ab. Die Prüfung hinterlegt den
Pfad in `.origin`. Auch ganz kleingeschriebene Pfade bleiben von der
früheren Kennung getrennt.

Bei der alten Kennung belegen selbst übereinstimmende Angaben in
`opened.json` und `project.json` nur ein mögliches Ziel. Die normale
Projektliste, Öffnen und Zugriffe über die Kennung trennen ungeklärte
Bestände von aktiven Prüfungen. Die lokale Sichtung liefert ein
Dateiverzeichnis und auf Wunsch einzelne Textseiten. Sie lädt keine
Projektsitzung. Vor der Bestätigung vergleicht der Dienst unter Sperre
erneut den gesamten Inhalt einschließlich der nur im ZIP sichtbaren
Dateien. Er legt den Nachweis neben dem Ziel ab und aktiviert ihn erst
durch Umbenennen des Ordners nach `projects/verified/<id>`. Nachweis,
Zielpfad, Kennung, Gerät und Ordneridentität müssen zusammenpassen.
Die Historie behält ihre Kennung. Eine spätere Ablage am alten Ort
bleibt ungeklärt. Der getrennte Neustart nutzt die neue Kennung und
übernimmt keine Altinhalte. Nachweise gehen nicht ins ZIP. Vor der
Ausgabe wird der vorbereitete Stand erneut geprüft.

### Prüfstände und Verlauf

[project-history.ts](../../../apps/service/src/project-history.ts) koordiniert
Einzelurteile, benannte und automatische Prüfstände sowie Folgeprüfungen. `Project`
liefert die aktuelle Prüfgrundlage und prüft die geöffneten Dateien und den Rahmen.
Zur Grundlage gehören auch die Aussagen des Lagebilds. Eine fehlende
`project.json` ist vor dem ersten Speichern zulässig. Geht die gespeicherte Datei
während der Arbeit verloren oder ist sie nicht mehr lesbar, scheitert die erneute
Prüfung des Rahmens.

[project-state.ts](../../../apps/service/src/project-state.ts) bildet gespeicherte
Prüfstände und den Arbeitsstand für Vergleiche aus denselben Fakten. Bei einer
Abschlussentscheidung übernimmt der Dienst die laufenden Aufträge einmal für
den automatischen Prüfstand und das Ergebnis der Folgeprüfung. Im Ergebnis
stehen nur die Aufträge des betreffenden Durchgangs.

[project-history-view.ts](../../../apps/service/src/project-history-view.ts)
verwendet für Punkturteile, Befundverlauf und Durchgang dieselbe Journalrevision.
Scheitert das Lesen, bleibt der Fehler für diese Ansicht sichtbar. Nur die
Auswertung eines laufenden Durchgangs fragt aktuelle Aufträge ab.

`packages/core/src/review-history.ts` beschreibt gespeicherte Stände und Änderungen.
`apps/service/src/review-store.ts` liest die bisherige `review.json`, das Format
mit `schema: 2` und die Erweiterung für [Angaben und Klärungen](pruefunterstuetzung-architektur.md)
mit `schema: 3`. Die erste bestätigte Änderung mit diesen Inhalten führt
das neue Format ein. Beim Schreiben unter projektweiter Sperre prüft der Dienst die Revision
und erkennt wiederholte Vorgänge. Er schreibt und prüft zunächst die über ihren SHA-256
adressierten Einträge. Eine atomare Umbenennung von `review.json` veröffentlicht
Arbeitsstand, Verweise und Prüfsumme gemeinsam. Fehlende oder beschädigte Einträge
sperren weitere Änderungen. Das ZIP enthält nur referenzierte Verlaufsobjekte.
Die [Beschreibung der Prüfstände](pruefstaende.md) erläutert den Übergang.

### Lokale Prüfunterstützung

[Stufe 5](pruefunterstuetzung-architektur.md#stufe-5-im-produkt) verwendet dieselben
zweisprachigen Inhalte im Handbuch, am Prüfpunkt und an der jeweiligen Entscheidung.
Die Anzeige hat keinen eigenen Dienstzugang für KI oder Speicherung. Die Navigation
zur Frage verwendet die aktuelle Punktkennung. Der vorhandene Lesebereich
prüft beim Sprung in Quelltext weiterhin Projekt, Pfad und Dateihash.

### Testbelege

[Der Kern](../../../packages/core/src/test-evidence.ts) trennt gemeinsame
Berichte, einzelne Ergebnisse und begründete Rücknahmen (111). Ein Ergebnis
bindet die Berichtsfassung, den Punkt, den Maßstab, die gewählten Dateihashes
und die Leselücken. Beim gesamten Prüfbereich zählt auch ein Zugang. Das
Urteil bindet die gemeinsam bestätigten Ergebnisfassungen. Eine Klärung oder
Behebung verweist auf eine einzelne Fassung am selben Punkt.

Beide Hosts nutzen den Schreibweg über `/api/support` mit Projekt, Revision,
Grundlage und Auftragskennung. [ProjectSupport](../../../apps/service/src/project-support.ts)
ermittelt die Bindung im Dienst. Unter der Projektsperre veröffentlicht
[review-store.ts](../../../apps/service/src/review-store.ts) den Arbeitsstand
und die Journalverweise gemeinsam. Beim Lesen und Schreiben müssen die
Prüfsummen der aktuellen Einträge zum Journal passen. Nur der lokale
Detailabruf und das ausdrückliche ZIP enthalten die aktuellen Belegtexte.
Prüfstände und abgeschlossene Folgeprüfungen halten den damaligen Stand der
Bewertung ohne diese Texte fest. Vergleiche nutzen diese gespeicherte Sicht.

### Folgeprüfung

[Der Kern](../../../packages/core/src/cycles.ts) berechnet die Abdeckung und prüft
Zuordnungen und Behebungen. Die [Oberfläche](../../../apps/ui/src/app/cycles.component.ts)
verwendet die [Schreibwege der Prüfung](pruefstaende.md#umgesetzt-in-stufe-4).
Der Dienst prüft Dateihashes und Zeilen und bindet laufende Aufträge an ihren Durchgang.
[cycle-report.ts](../../../packages/core/src/cycle-report.ts) liefert das Ergebnis
des laufenden Durchgangs und hält es bei Abschluss im Verlauf fest.
[Übersicht, Prüfbogen und PDF](pruefstaende.md#umgesetzt-in-stufe-5) verwenden
dieselbe Auswertung. Die Auswahl eines Durchgangs ist rein lesend.

### Gegenprüfung

`packages/core/src/finding.ts` beschreibt die fünf Angaben je neuem Befund.
`challenge.ts` im Kern bestimmt Prüfbereich, Antwortform und Gültigkeit. Das gleichnamige
Modul im Dienst bereitet Vorschau und Aufruf aus denselben Daten vor. `project-check-calls.ts`
prüft die Bestätigung. `review-results.ts` hält jeden Versuch in einer eigenen Revision
fest. Eine andere Gruppe derselben Runde oder ein manuell gespeicherter Prüfstand
macht eine Antwort für sich genommen nicht ungültig. Eine inzwischen angenommene
Antwort auf dieselbe Frage oder ein Wechsel des Durchgangs verweist die verspätete
Antwort in den Verlauf. Die Oberfläche und der Bericht lesen [Ergebnis und Grenzen](gegenpruefung.md) getrennt vom Urteil.

### Prüfstandsvergleich

`packages/core/src/comparison.ts` vergleicht gespeicherte Grundlagen und Auswertungen.
`apps/service/src/project-comparisons.ts` prüft die gewählten Stände und verwaltet
je geöffnetem Projekt die Kennungen und Dateiindizes der letzten drei erfolgreichen
Vergleiche. Nur für einen Vergleich mit dem Arbeitsstand fragt es diesen bei
`Project` ab. `compare-source.ts` und `git.ts` lesen bei Bedarf den passenden Text.
Die Oberfläche zeigt die Ergebnisse in Abschnitten und lädt die Textseiten erst beim
Öffnen einer Datei. Die [Dienstgrenze](pruefstaende.md#umgesetzt-in-stufe-3) bindet die
Dateiauswahl an einen Vergleich im geöffneten Projekt. Ein zweiter Ordner bleibt
außerhalb der Projektablage.

## Vertrauensgrenzen

- **Das geprüfte Projekt** ist nicht vertrauenswürdig. Es wird gelesen, nie
  ausgeführt, nie beschrieben. Sein Git wird nur über `git.ts` gelesen. Symbolischen
  Links wird nicht gefolgt.
- **Antworten der Modelle** sind nicht vertrauenswürdig. Ihre Form wird geprüft,
  ihre Fundstellen gegen die gesendeten Dateien, und sie werden als Text gezeigt.
  Eine Antwort, die durchfällt, wird ganz verworfen.
- **Katalogdateien** sind Eingaben des Nutzers und werden streng gelesen: ein
  unbekannter Schlüssel, und die Datei wird abgelehnt.
- **Der Nutzer** bestätigt jeden Aufruf eines Modells in der App.

## Übung Kranich

[Entscheidung 120](entscheidungen.md#120-kranich-als-erste-interaktive-übung).
Die modale Angular-Ansicht lässt die bisherige Arbeitsfläche bestehen.
Nur übernommene Handlungen gehen über `POST /api/practice` an den gemeinsamen
Host. Der Übungsdienst hat keinen Zugriff auf die Projektinstanz oder
Modellanbindungen. Er liefert ausgewählte Lesetexte der eingebetteten Ausgabe,
keine Dateien aus dem zu prüfenden Projekt. Die Anwendungssprache bleibt gleich.

`packages/core/src/practice.ts` prüft die Handlungen, berechnet den Katalog
mit `pointsFor` und leitet Beleglücken ab. Der Dienst liest die Handlungen
je Versuch unter `practice/<UUID>.json` im Datenverzeichnis erneut ein.
Prüfstände bezeichnen eine Position in diesem Verlauf. Vor Änderungen
prüft er unter Sperre Kennung, Materialfingerabdruck und Revision und
ersetzt die Datei atomar. Eine abweichende oder beschädigte Ausgabe bleibt
unangetastet. Eine automatische Migration gibt es noch nicht.

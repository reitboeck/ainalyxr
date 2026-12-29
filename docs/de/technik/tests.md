# Tests

[English](../../en/engineering/testing.md) | [Deutsch](tests.md)

```shell
pnpm test
```

prüft zuerst die gemeinsamen Schnittstellentypen und führt dann Vitest in jedem
Paket aus. Die [Desktop-Abnahme](#desktop-abnahme) hat einen eigenen Aufruf.

## Bau und Paket

Die [Oberflächentests](../../../apps/ui/test/viewer-build.test.ts)
verwerfen eine fehlende, doppelte oder eingebettete DOMPurify-Kopie sowie
Lizenztexte unter einem falschen Paketnamen. Die [Pakettests](../../../apps/desktop/test/packaging.test.ts)
simulieren einen erfolgreichen Prozess ohne neues Ergebnis, eine alte App,
leere Dateien und fehlende Lizenzhinweise. Die Testdateien sind erfunden.

Für die [Bauprobe](../aus-dem-quelltext-bauen.md) je Node-Version in
einem frischen Ordner mit festem Lockfile installieren. Nach dem Paketbau
die ausführbare Datei, die Signatur und die Hinweise unter
`Contents/Resources/licenses/` prüfen. Zum Vergleich der gepackten
Anwendung auf demselben Mac in beiden Kopien ausführen.

```shell
shasum -a 256 build/desktop/ainalyxr-darwin-arm64/ainalyxr.app/Contents/Resources/app.asar
```

Der Vergleich gilt für dieses Archiv. Die Ad-hoc-Signatur und die
Electron-Laufzeit liegen außerhalb.

## Urteilshilfe

Die [UI-Tests](../../../apps/ui/test/verdict-help.test.ts) prüfen getrennte
Entwürfe, Vorschau, Konflikte, Belegpflichten und die rein lesende Durchsicht.
Die [Kerntests](../../../packages/core/test/review.test.ts) prüfen das erneute
Entscheiden nach einer Änderung des Befundgrunds. Die [Desktop-Abnahme](../../../apps/desktop/test/acceptance.ts)
prüft unter anderem die Vorschau beim Schreibschutzfall, konkurrierende
Änderungen und die Trennung von privaten Gedanken und gespeichertem Grund
in Prüfverlauf und PDF.

## Hilfe am Prüfpunkt

[Redaktion](../../../apps/ui/test/handbook.test.ts) prüft in beiden Sprachen
die 41 festen Kennungen, GD0, die Verfahrenshilfen für GD und EN sowie
alle Einstufungsfragen und acht weitere Entscheidungen. Die Tests vergleichen
den Bestand mit dem Katalog und der [Prüfmatrix](hilfen-pruefung.md).
Sie gleichen die Fragen und Kriterien der langen Beispiele mit dem Kern ab
und prüfen die Zuordnung der Beleghinweise, Übungsfelder, Übersetzungen,
getrennte Auflösungen und die Zurückweisung doppelter Abschnitte oder
Lösungszeilen in den fünf langen Werkstattbeispielen.
Der [Diensttest](../../../apps/service/test/flow.test.ts) prüft Projektwechsel,
falschen Hash, Änderungen gleicher Länge und fehlende Dateien. Die Desktop-Abnahme
prüft die Suche ohne Projekt, die Fokusrückgabe in die offene Themengruppe,
alle 44 Themen mit ihren Auflösungen und Beleghinweisen, das Öffnen von S5
ohne Bestätigung und den Rücksprung an GD1 und EN2. Bei TE3 prüft sie
den Hinweis zum externen Testbeleg auch unter Anwenden. Bei MI3 prüft sie eine angefangene Notiz,
den Tastaturweg in den Betrachter, eine Änderung während des Lesens, die
Fokusrückgabe und den gesperrten erneuten Sprung. Die Verständlichkeit für
neue Prüfer bleibt eine Aufgabe für die [Erprobung mit Anwendern](erprobung.md).

## Journal und Ausgabegrenzen

[Darstellung](../../../apps/ui/test/point-help.test.ts) prüft Zweck und Endpunkte
bei MI3, Art der Außenwirkung und Zuordnung der KI bei UB2.
[Kern](../../../packages/core/test/review-support.test.ts) und
[Dienst](../../../apps/service/test/support.test.ts) prüfen Fassungen, mehrere
Bezüge, Teilantwort, Wiederholung, Konflikt, alte Daten, Beschädigung, historischen
Stichtag, Druckkontrolle und ZIP. Eine während des Lesens geänderte Notiz
stoppt die Ausgabe auch bei gleicher Journalrevision. [Abbrüche](../../../apps/service/test/review-history.test.ts)
simulieren eine volle Platte und eine zurückgehaltene Übergabe.
Die Desktop-Abnahme lädt erfundene Einträge über den internen Speicherweg.
Sie prüft den gezielten Abruf des privaten Verlaufs, den Prüfbogen und die
PDF-Ausgabe vor und nach Widerruf in beiden Sprachen. Die Textprüfung der
PDFs benötigt `pdftotext`. Die Desktop-Abnahme erfasst auch eine Angabe und eine
Sachfrage, bricht das Beenden mit freiem Entwurf ab und prüft Klärung,
erneute Bestätigung und die Ausgabe ohne private Texte. Diensttests prüfen
Einzel- und Sammelurteile, S5, neue Fassungen, die Neuzuordnung entfallener
Bezüge und Weitergaberegeln während der Wartezeit. Die
[Prüfanfragen](../../../apps/service/test/review-questions.test.ts) berücksichtigen
auch frühere KI-Aussagen in Dokumentationsprüfungen.

## Schnittstellen

[Der Typvergleich](../../../apps/ui/test/contracts.ts) verwendet die aktuellen
Quellen von Dienst, Kern und Oberfläche. Er prüft die Pflichtfelder in Übersicht,
Dateiansicht, Lagebild, Arbeitsanweisungen zu Widersprüchen und Bericht.
Er prüft auch, welche Daten im Verlauf und im Bericht vorkommen dürfen. Ein Prüfstandsmanifest
im Verlauf oder der Quelltext in einem Berichtskommentar lässt die Prüfung
scheitern. Bei älteren Aufrufdaten und einzelnen Modellinhalten, die der Dienst
als `unknown` führt, prüft er nur das Vorhandensein der Felder.

[Die Tests der Webanfragen](../../../apps/ui/test/review-api.test.ts) prüfen
mehrfach ausgewählte Dateien, ein geschlossenes Projekt und die Fehlermeldung
bei einem abgelaufenen Vergleich. Sie ersetzen `fetch` und benötigen keinen Server.

## Was getestet wird

- **packages/core**: die Fachregeln direkt: Umfang und Ordnerregel, Fakten und
  Namenslisten, Prüfung der Antworten (Form, Fundstellen, Zitate), Einstufung und
  Pflichtregeln, Urteile, Unauffälliges, Freigaberegel, veraltete Ergebnisse, Aussagen
  und Annahme, das Lesen der Kataloge (jede Ablehnung), Abgleich mit Bild und Wegen,
  Prompts in beiden Sprachen (Grenzen, Schlüssel der Antwortform, der Satz gegen
  Injection).
- **apps/service**: die Anwendungsfunktion von Anfang bis Ende gegen vorübergehende
  Projektordner und einen vorübergehenden Datenordner, mit einem Stand-in-Client
  (`apps/service/test/stand-in.mjs`), der antwortet, indem er den Prompt erkennt. Kein
  Test ruft ein echtes Modell auf. Abgedeckt: Öffnen, Sichtung, Lagebild, Teile,
  gestufte Zusammenfassung, Kommentare, Fragen zu Prüfpunkten, Zerlegen der Vorgabe,
  Verwerfen, Abbrechen, die Grenze von höchstens zwei gleichzeitigen Aufrufen, Export und Löschen, Sprachen,
  Einstellungen, Geheimnisse.
- **apps/ui**: die Logik in einfachem TypeScript neben den Komponenten (nächster
  Schritt, Prüfbogen, Bericht, Layout, Notizen, Teilung, Projekte …).
- **apps/desktop**: die Sicherheitshelfer und der Vertrag zwischen Fenster und Host.

[Prüfstände](../../../apps/service/test/review-history.test.ts) werden mit alten
Daten, konkurrierenden Fenstern, wiederholten Vorgängen, simuliertem Platzmangel und
beschädigtem Verlauf geprüft. Weitere Tests verfolgen ersetzte Treffer, zurückgenommene
Hinweise, verspätete Antworten und den ZIP-Inhalt. Die Desktop-Abnahme speichert vor
der Einstufung, prüft beide Abschlussarten und liest nach dem Wiederöffnen den
Befundverlauf bis zu einem gewählten Stand.

Die [Kernfälle](../../../packages/core/test/review.test.ts) der Folgeprüfung prüfen
zwei Befunde am selben Pflichtpunkt, eine Entfernung mit Aufrufern und die Rücknahme
von Belegen. [Diensttests](../../../apps/service/test/review.test.ts) prüfen den
Rückfall im dritten Stand, späte Antworten und Neustart. Sie unterscheiden auch
eine verschobene Beobachtung von einem neuen Treffer und einen tatsächlich entfernten
Pfad von einer Datei, die Git inzwischen ignoriert. Der
[Gruppentest](../../../apps/service/test/check-groups.test.ts) wiederholt nur eine
von zwei Gruppen. Die Desktop-Abnahme dokumentiert eine Nachprüfung, beendet den Durchgang
ohne Entscheidung und bestätigt eine Behebung mit anschließendem Einzelurteil.

Der [Berichtsfall](../../../packages/core/test/review.test.ts) verfolgt fünf Befunde
und sechs Beobachtungen, die offene Zuordnung und den Wechsel zwischen Gesamtfrage
und Gruppen. [Oberflächentests](../../../apps/ui/test/cycle-report.test.ts) prüfen
die Auswahl und den Projektwechsel. Die Desktop-Abnahme vergleicht den laufenden
und einen früheren Durchgang in Übersicht, Prüfbogen und gedrucktem PDF auf Deutsch
und Englisch. Die Diensttests prüfen [ZIP und Löschen](../../../apps/service/test/review.test.ts),
[fehlende Verlaufsobjekte](../../../apps/service/test/review-history.test.ts) und
[abgelehntes Löschen](../../../apps/service/test/store.test.ts).

## Prüfstände und Folgeprüfungen

Die [Diensttests zum Prüfverlauf](../../../apps/service/test/review-history.test.ts)
prüfen auch Änderungen zwischen zwei Lesevorgängen.

| Fall | Erwartung |
| --- | --- |
| Ein Auftrag endet während der Abschlussentscheidung | Automatischer Prüfstand und Durchgangsergebnis stimmen bei den Aufträgen dieses Durchgangs überein. |
| Geänderte Aussage im Lagebild bei denselben Dateien und demselben Zeitstempel | Das alte Fenster kann keinen Prüfstand mit der früheren Grundlage speichern. |
| Gespeicherte Projekteinstellungen werden unlesbar oder verschwinden | Weder ein neuer Prüfstand noch eine Entscheidung gelangen ins Journal. Ein frisches Projekt lässt sich weiterhin sofort festhalten. |
| Das Journal ist einmalig nicht lesbar | Die Übersicht zeigt den Fehler und keine Urteile. Erst die nächste erfolgreiche Abfrage liefert die Urteile wieder. |
| Ein früherer Abschluss wird während einer neueren Folgeprüfung ausgewählt | Das alte Ergebnis bleibt im Bericht erhalten, auch nach dem Ende des neueren Durchgangs. |

## Projektöffnung und parallele Bearbeitung

- [Projektöffnung](../../../apps/service/test/project-session.test.ts) prüft
  fehlende, beschädigte und fremde Einstellungen, den Projektwechsel während
  eines Schreibvorgangs, Änderungen in zwei Tabs und Konflikte je Notiz.
  Eine wartende Sichtung stoppt bei einer anderen Projektsprache. Ändert
  ein zweites Fenster allein die Bedrohungsannahme, läuft die Sichtung
  weiter und die neue Annahme bleibt gespeichert.
- [Abbruch](../../../apps/service/test/cancel.test.ts) prüft mit Ersatzprogrammen
  die Sprachbindung in der Warteschlange, beim Freiwerden eines Platzes,
  während des Ladens in LM Studio und bei einer abgelehnten Codex-Vorprüfung.
- [Verlauf](../../../apps/service/test/review-history.test.ts) simuliert einen
  vollen Datenträger beim Speichern der Projektsprache und beim Ersetzen des
  Besuchsvergleichs. [Werkzeuge](../../../apps/service/test/tools.test.ts)
  prüft die bewusste Wiederaufnahme in einem zweiten Fenster.
- [Desktop-Abnahme](../../../apps/desktop/test/acceptance.ts) ändert eine
  Notiz hinter dem offenen Editor. Sie prüft den Hinweis, den Entwurf und
  die Datei auf Deutsch und Englisch. [Zwei Hosts](../../../apps/service/test/review-hosts.ts)
  prüfen zusätzlich eine veraltete Löschung und eine konkurrierende Rahmenänderung.

## Änderungen während des Lesens

Die Tests lösen die Änderung gezielt zwischen zwei Leseschritten aus. Sie prüfen
den automatischen Neuaufbau und den Abbruch bei der zweiten Änderung (103).

| Fall | Erwartung | Test |
| --- | --- | --- |
| Die Grundlage ändert sich bei beiden Versuchen | Übersicht und Bericht brechen nach zwei Lesevorgängen mit einem Hinweis ab. | [Prüfverlauf](../../../apps/service/test/review-history.test.ts) |
| Anfrage mit Projekt, Revision und Prüfgrundlage | Die neue Fassung ist lesbar. Für den Druck ist ein neuer Auftrag nötig (109). Das Wiederholen der veralteten Anfrage scheitert. | [Dienst](../../../apps/service/test/store.test.ts), [Oberfläche](../../../apps/ui/test/cycle-report.test.ts) |
| Ein anderes Fenster bearbeitet GD0 | Eine Entwurfsänderung lässt ein unabhängiges Urteil zu. Übernahme und Ausschluss sperren das Urteil aus der alten Ansicht. | [Vorgaben](../../../apps/service/test/statements.test.ts) |
| Der erste Auftrag bindet die Projektsprache | Er bleibt in der Übersicht sichtbar. Nach einem fehlgeschlagenen Abruf verfolgt die Oberfläche bereits gestartete Aufträge weiter. | [Dienst](../../../apps/service/test/review-history.test.ts), [Oberfläche](../../../apps/ui/test/notices.test.ts) |
| Neues Lagebild und anschließende Rücknahme der Einstufung | Die Übersicht kombiniert das alte Lagebild nie mit der späteren Einstufung. Auch der Bericht erkennt deren Rücknahme. | [Prüfverlauf](../../../apps/service/test/review-history.test.ts) |
| Die ausgewählte Folgeprüfung endet und eine weitere beginnt | Die Auswahl zeigt den früheren Abschluss getrennt vom neuen laufenden Durchgang. | [Prüfverlauf](../../../apps/service/test/review-history.test.ts) |
| Der gewählte Zielkatalog ändert sich | Übersicht und Prüfgrundlage berücksichtigen denselben Katalog. | [Einstufung](../../../apps/service/test/classification.test.ts) |
| Ein anderes Fenster schließt eine Vorgabe aus | Dateiliste, GD0 und Prüfgrundlage stimmen überein. | [Vorgaben](../../../apps/service/test/statements.test.ts) |
| Ein Widerspruch wird als unerheblich markiert | Der Bericht zeigt die Markierung und sperrt die zugehörige Anweisung. | [Korrekturanweisungen](../../../apps/service/test/fixes.test.ts) |

## Lagebild und Einstufung

| Fall | Erwartung | Test |
| --- | --- | --- |
| Zwei Fenster bestätigen gleichzeitig S2 und S3 | Nach erneutem Öffnen bleiben beide Bestätigungen erhalten. | [Dienst](../../../apps/service/test/classification.test.ts) |
| Eine gespeicherte Antwort oder Festlegung ist beschädigt | Die Einstufung beginnt leer. Auch die Projektliste übernimmt keine Festlegung. Lesen ändert die Datei nicht. | [Kern](../../../packages/core/test/classification.test.ts), [Dienst](../../../apps/service/test/classification.test.ts) |
| Eine Datei ändert sich, `constructor` und `toString` kommen hinzu | Lagebild, Einstufung und Bericht zeigen eine geänderte und zwei zuvor nicht erfasste Dateien. | [Abdeckung](../../../apps/service/test/classification.test.ts) |
| Leerer Umfang in englischer Oberfläche | Die Meldung erscheint auf Englisch. Kein Auftrag startet. | [Sprache](../../../apps/service/test/i18n-service.test.ts) |
| Erneuter Start während der Vorbereitung oder bei laufender Gruppe | Die Vorbereitung bleibt einmalig. Während des Aufrufs erhält der zweite Start denselben Auftrag. | [Stufen](../../../apps/service/test/synthesis-stages.test.ts) |

## Dateikommentare und Rückfragen

| Fall | Erwartung | Test |
| --- | --- | --- |
| Geänderte Aussage oder weitere Antwort seit der Vorschau | Die App verlangt eine neue Bestätigung. Kein Auftrag startet. | [Kontext](../../../apps/service/test/context.test.ts), [Rückfragen](../../../apps/service/test/followups.test.ts) |
| Möglicher Schlüssel in der ausgewählten Aussage | Der Aufruf bleibt bis zur Freigabe angehalten. Die Meldung nennt nur die Stelle. | [Freigabe](../../../apps/service/test/held.test.ts) |
| Zwei Prozesse fragen zum selben Kommentar | Dieselbe Stelle ist gesperrt. Fragen zum ganzen Kommentar und zu einem Abschnitt können parallel laufen. Beide Antworten bleiben erhalten. | [Desktop und Webdienst](../../../apps/service/test/review-hosts.ts) |
| Beschädigte Historie oder unvollständiger Schreibvorgang | Eine unlesbare Historie bleibt unverändert. Temporäre Kommentare zählen in keiner Ansicht. | [Rückfragen](../../../apps/service/test/followups.test.ts), [Kontext](../../../apps/service/test/context.test.ts) |

## Widersprüche und Arbeitsanweisungen

- [Fachlogik](../../../packages/core/test/fixes.test.ts) prüft fehlende Belege,
  frühere unvollständige Bindungen und beschädigte Markierungen.
- [Dienst](../../../apps/service/test/fixes.test.ts) prüft konkurrierende Markierungen,
  überholte Bestätigungen, einen neuen Lagebildinhalt bei gleichem Zeitstempel,
  geänderte Auswahlhinweise aus einem zweiten Fenster und den Umgang mit Altdaten.
  Ein möglicher Schlüssel im GD0-Hinweis hält den Auftrag an. Einer außerhalb des
  gesendeten Codeauszugs tut das nicht.
- [Oberfläche](../../../apps/ui/test/fixes.test.ts) prüft die Gruppierung nach einer
  Markierung und verhindert das Kopieren einer inzwischen ersetzten Anweisung.

## Testmatrix für den Prüfstandsvergleich

| Fall | Erwartung | Test |
| --- | --- | --- |
| Leselücke, anderer Pfad, identische Kopien, gleiche Befundtexte | Keine erfundene Entfernung, Zuordnung oder Behebung | [Kern](../../../packages/core/test/comparison.test.ts) |
| Neue Netzstelle, abgewählte Dokumentation, Beleg geändert | Bezüge bis zur Datei, keine früheren Belegtexte | [Prüfung](../../../apps/service/test/review.test.ts) |
| Neue offene Markdown-Datei nach Annahme | GD0 und PDF nennen die Datei. Eine Datei im Unterordner lässt die Annahme unberührt. Unveränderte Aussagen behalten ihr Urteil. | [Vorgaben](../../../apps/service/test/statements.test.ts), [Desktop](../../../apps/desktop/test/acceptance.ts) |
| Ausgeschlossenes Analysewerkzeug | Keine Builddatei in der Sichtung. Auch ein Unterordner im Plan holt die Dateien nicht zurück. Nach dem Öffnen mit einem neu erkannten Werkzeug lässt sich sofort ein Prüfstand speichern. | [Werkzeuge](../../../apps/service/test/tools.test.ts) |
| Fehlerhafte Sichtungsantwort | Eine ungültige Sendeentscheidung verwirft die ganze Antwort. Umfang und früherer Plan bleiben erhalten. | [Plan](../../../packages/core/test/plan.test.ts), [Dienst](../../../apps/service/test/tools.test.ts) |
| Umfang in zwei Fenstern | Unabhängige Änderungen und gleichzeitige neue Notizen bleiben erhalten. Eine überholte Sichtungsvorschau erlaubt keinen Versand. | [Werkzeuge](../../../apps/service/test/tools.test.ts), [Kontext](../../../apps/service/test/context.test.ts) |
| Dateiauswahl | Importe und lokale Fakten folgen dem Umfang. Für Dokumentation gelten eigene Regeln. Bei GD0 mitgesendete Vorgaben erscheinen nicht als Lücke im Plan. | [Umfang](../../../apps/service/test/scope.test.ts) |
| Umfang während der Sichtung | Änderungen im selben und im zweiten Fenster bleiben erhalten. Die Vorschau nennt ausgelassene Builddateien. Ein Klick übernimmt den Plan. Bewusste Ausschlüsse bleiben mit Grund im PDF. | [Kontext](../../../apps/service/test/context.test.ts), [Desktop](../../../apps/desktop/test/acceptance.ts) |
| GD0 in zwei Fenstern | Unabhängige Dateientscheidungen bleiben erhalten. Übersicht und Dateiansicht zeigen dieselbe Rolle und denselben Prüfumfang. Ein inzwischen veralteter Sichtungsplan ändert den Umfang erst nach Bestätigung. Eine alte Bestätigung oder späte Zerlegung überschreibt keine Korrektur. | [Vorgaben](../../../apps/service/test/statements.test.ts) |
| Beschädigte Vorgabedaten | Ungültige GD-Zähler, widersprüchliche Entscheidungen und unvollständige Läufe werden abgewiesen. | [Zerlegung](../../../packages/core/test/statements.test.ts) |
| Geänderte Frage bei gleicher GD-Kennung | Nur betroffene Urteile und Antworten veralten | [Vorgaben](../../../apps/service/test/statements.test.ts) |
| S13, neuer TE4-Zielwert und andere EN1-Regel | EN2 bleibt gültig | [Einstufung](../../../apps/service/test/classification.test.ts) |
| Vierter erfolgreicher Vergleich, abgewiesener Versuch, erneutes Öffnen | Nur die letzten drei erfolgreichen Vergleiche der jeweiligen Instanz können Text laden. | [Dienst](../../../apps/service/test/comparison.test.ts) |
| Früherer Commit, anderer Ordner, falscher Hash, Link, Binärdatei | Nur passende reguläre Texte, kein neuer Besuch | [Dienst](../../../apps/service/test/comparison.test.ts) |
| Gleiche Bytes, andere Auswahl oder offene Gruppen | Auswirkungen bleiben sichtbar | [Oberfläche](../../../apps/ui/test/comparison.test.ts) |
| Zwei Abschlüsse, vertauschte Seiten, geänderte Vorgabe und lokale Textquelle | Unveränderte Stände und schreibgeschützter Monaco-Vergleich in beiden Sprachen | [Desktop](../../../apps/desktop/test/acceptance.ts) |

## Befunde und Gegenprüfung

Die [Vorbereitung](../../../apps/service/test/review-questions.test.ts) lässt sich
ohne geöffnetes Projekt prüfen. Die Tests vergleichen Vorschau und Aufruf, trennen
Dokumentation und Code und prüfen die Dateiauswahl je Gruppe. Die
[Gruppentests](../../../apps/service/test/check-groups.test.ts) prüfen, dass ein
möglicher Schlüssel in der zweiten Gruppe den Start der gesamten Auswahl anhält.
Beim [Dateivergleich vor dem Speichern](../../../apps/service/test/open.test.ts)
zählen auch Änderungen an Binärdateien und neue Leselücken.

Die [Kernfälle](../../../packages/core/test/challenge.test.ts) prüfen Pflichtfelder,
fehlerhafte Zitate und die Trennung von Widerspruch und Beleg. Die
[Diensttests](../../../apps/service/test/review.test.ts) prüfen unter anderem die
Auswahl der Dateien, Daten des Prüfers, Abbruch, verworfene Antworten und einen ganzen
Durchgang während eines laufenden Aufrufs. Die Desktop-Abnahme prüft Bestätigung,
Begründungspflicht und PDF in beiden Sprachen. Die zusätzlichen
[Abnahmeläufe](gegenpruefung.md) für Versionswechsel, parallele Hosts und große
Verläufe laufen separat.

## Aufträge und Berichte

| Fall | Erwartung | Test |
| --- | --- | --- |
| Ausgewählte Datei inzwischen entfernt | Der Bericht nennt die fehlende Datei einmal und führt den früheren Aufruf als veraltet auf. | [Bericht](../../../apps/service/test/report.test.ts) |
| Zwei Aufträge desselben Projekts enden gleichzeitig in zwei geöffneten Instanzen | Beide Einträge bleiben in der Verbrauchsdatei und in der Summe erhalten. | [Verbrauch](../../../apps/service/test/usage.test.ts) |
| Projektwechsel bei gleichen Dateien | Die Bestätigung für das erste Projekt löst im zweiten keinen Aufruf aus. | [Projekte](../../../apps/service/test/store.test.ts) |
| Andere Zuordnung bei gleichen Teilnamen oder geänderter GD0-Hinweis | Fortsetzen wird gesperrt. Prüfernotizen und reine Hinweise des Plans lassen die Anfrage unverändert. Ältere Läufe ohne Nachweis bleiben sichtbar. | [Kontext](../../../apps/service/test/context.test.ts) |
| Umfang oder Einstufung ändert sich während der Wartezeit | Kein Versand der überholten Frage und kein Verbrauch. Eine unabhängige Antwort und ein manueller Prüfstand lassen die nächste Gruppe zu. | [Kontext](../../../apps/service/test/context.test.ts), [Gruppen](../../../apps/service/test/check-groups.test.ts) |
| Einzelne Änderungen während einer Sammelanfrage (102) | Unveränderte Gruppenfragen laufen weiter, auch nach einer unabhängigen Korrektur im GD0-Entwurf eines anderen Fensters. Eine geänderte Teileinteilung stoppt alle wartenden Teile der gemeinsamen Lagebildvorschau. | [Gruppen](../../../apps/service/test/check-groups.test.ts), [Kontext](../../../apps/service/test/context.test.ts) |
| Zusätzliche Wartezeit beim Anbieter | Nach dem Laden des lokalen Modells und nach der Codex-Vorbereitung greift die letzte Prüfung. Ein geladenes Testmodell wird auch nach Ablehnung entladen. | [Lokaler Testserver](../../../apps/service/test/cancel.test.ts), [Codex-Testersatz](../../../apps/service/test/codex.test.ts) |
| Gleiche Geheimnisfundstelle, anderer mitgesendeter Kontext | Die vorige Freigabe erlaubt keinen Versand. | [Kontext](../../../apps/service/test/context.test.ts) |
| Abbruch genau bei Freigabe des Warteschlangenplatzes | Der Client wird nicht aufgerufen. Der Platz wird frei und der Verbrauch bleibt unverändert. | [Abbruch](../../../apps/service/test/cancel.test.ts) |
| Zwei Fenster setzen denselben Lauf fort oder eines verwirft ihn vorher | Höchstens eine Fortsetzung gelingt. Nach dem Verwerfen scheitern beide. | [Läufe](../../../apps/service/test/runs.test.ts) |
| Ein Teil wird nach dem Verwerfen des Laufs fertig | Das Ergebnis bleibt erhalten. Der Lauf erscheint nicht erneut. | [Läufe](../../../apps/service/test/runs.test.ts) |
| Einen angehaltenen Lauf verwerfen, während ein anderes Projekt Aufträge hat | Die Übersicht enthält weiterhin Sprache und projektübergreifende Aufträge. | [Projekte](../../../apps/service/test/store.test.ts) |

## Testbelege (107, 111)

- [Kern](../../../packages/core/test/review.test.ts) prüft alle elf T-Punkte,
  alte Urteile, informierende Punkte, gemeinsame Quellen, Teilbereiche, neue
  Dateien, Maßstab, Leselücken, Restrisiko, Behebung und eingefrorene Bewertung.
- [Dienst](../../../apps/service/test/support.test.ts) prüft Zuordnung, Klärung,
  Rücknahme, Neustart, Abschluss und getrennte Inhalte von Journal, Bericht und ZIP.
- [Formular](../../../apps/ui/test/test-evidence.test.ts) prüft Pflichtangaben,
  Dateiauswahl und Fassungen. Die Desktop-Abnahme geht bei TE3 vom Freitext über
  die ausdrückliche Bewertung und Gesamtbestätigung bis zum Prüfbogen und
  durchsucht das erzeugte PDF in beiden Sprachen nach privaten Beispieltexten.

## Desktop-Abnahme

Bei der Einstufung prüft die Abnahme in beiden Sprachen, dass die
Seitenleiste die begründete Nichtanwendbarkeit und entscheidende Sachfragen
als Teil der Freigaberegel nennt. Die Einstufung und der Abschluss greifen
auf denselben Regeltext zu.

```shell
pnpm test:acceptance
```

Der Befehl baut ainalyxr und startet die [Desktop-Prüfung](../../../apps/desktop/test/acceptance.ts)
auf Deutsch und Englisch mit getrennten temporären Profilen für den
[Erstdurchlauf](erstdurchlauf.md) und die weiteren Fälle. Das Electron-Fenster bleibt
im Hintergrund. Die Prüfung bedient die Angular-Oberfläche über ihre Steuerelemente.
Ordner- und Speicherortauswahl liefern Testpfade. Preload, IPC, Dienst, Speicherung und
PDF-Erzeugung laufen wie in der Desktop-App. Alle KI-Antworten stammen aus dem Testclient.
Der erfundene Java-Quelltext wird nur gelesen. Der Lauf löscht seine Testordner beim Beenden.

| Änderung im Testprojekt | Erwartung |
| --- | --- |
| Einstiegsinterview und Kranich mit Entwurf | Wer das Verwerfen abbricht, kann weiterschreiben. Escape im offenen Verzeichnis führt zu dessen Überschrift zurück. |
| Kleinstes Desktopfenster bei 200 Prozent Zoom | Der Arbeitsbereich bleibt nutzbar, das fokussierte Fragefeld frei. Übungsreiter überlappen sich nicht und eine lange Vorgabe bricht im Bogen um. |
| Dateiliste und Rückweg aus einem Prüfpunkt | Ein Tabstopp für die Liste, Pfeile für deren Einträge. Eingabe und Leertaste führen vom Prüfpunkt zur Liste zurück. |
| Löschung im Handbuch suchen | Titel, Kennung und kombinierte Suche finden denselben Prüfpunkt. |
| Kranich mit zwei gleichnamigen Prüfständen | Die Nummer unterscheidet die Stände. Das frühere Verzeichnis bleibt auf die damaligen Belege beschränkt. |
| Sichtung, zwei Teile, Zusammenfassung | Der vor der Zusammenfassung erstellte Kommentar veraltet im offenen Reiter, weil Aussagen hinzukommen. Er lässt sich erneuern. |
| Markierung nach einer Arbeitsanweisung | Nur die betroffene Anweisung verliert ihren Kopierknopf. Der Bericht weist sie getrennt mit Begründung aus. |
| Rückfragen vor und nach der Erneuerung | Die frühere Antwort bleibt als solche sichtbar. Die neue Rückfrage geht nach der Bestätigung ohne früheren Verlauf an den Testclient. |
| Einstufung, Vorgabe einordnen, zerlegen und annehmen | Die Auswahl bei GD0 ändert den mitgesendeten Hinweis. Eine neue Sichtung liefert den Vergleichsstand für die folgenden Fälle. |
| Spätere KI-Abweichung an MA1 | Urteil bleibt erfüllt. Punktansicht und PDF weisen auf die Abweichung hin. |
| Abschluss und erneutes Öffnen | Nach Beurteilung aller Pflichtpunkte lässt sich der Einsatz erlauben und die Entscheidung zurücknehmen. Die gespeicherte Ablehnung und der externe Beleg bleiben erhalten. |
| Beleg an TE3 entfernen | Urteil und Abschluss veralten. Der entfernte Beleg fehlt im neuen PDF. |
| Regel EN1 ändern, S13 erneut bestätigen | EN1 veraltet, EN2 bleibt gültig. |
| A.java ändern | Sichtung, Lagebild, MI2 und die spätere Antwort zu MA1 veralten. Das vor dieser Antwort gefällte MA1-Urteil bleibt gültig. |
| Umfang einengen und Plan erneut anwenden | Abbrechen erhält den Umfang. Erst die Bestätigung übernimmt den Vorschlag. Der Plan bleibt veraltet. |
| Quelldatei zurücksetzen, README ändern | Sichtung, Lagebild und GD0 veralten. Der Bericht weist den alten Plan aus. |
| Früheres Speicherformat ohne Kontext | Kommentar und Plan sind ungeprüft. Der Bericht benennt die fehlende Liste der ursprünglich mitgesendeten Texte. Auch nach dem Abschluss lässt sich der Kommentar erneuern. |

Der Test prüft, dass der PDF-Druck abgeschlossen ist. Wenn `pdftotext` vorhanden ist,
vergleicht er außerdem Textstellen im erzeugten PDF. Andernfalls meldet er die ausgelassene
Textprüfung. Er prüft weder die nativen Dateidialoge noch ein installiertes Paket. Für
ältere Daten, Aufrufe während eines Wechsels und Änderungen außerhalb gekürzter Auszüge
siehe [Kontexttests im Dienst](../../../apps/service/test/context.test.ts).

## Regeln für Tests

- Teste Verhalten und den Fehlerfall. Ein Test, der nur die Abdeckung erhöht, ist
  Rauschen.
- Ruf nie ein Modell auf. Erweitere stattdessen den Stand-in.
- Führ nie Code eines geprüften Projekts aus, auch nicht in einem Test. Fixtures sind
  erfundene Projekte.
- Texte: Ein Test, der einen Satz prüft, prüft ihn in beiden Sprachen oder prüft den
  Schlüssel statt des Wortlauts.

## Was von Hand geprüft wird

Änderungen an der Oberfläche werden in der laufenden App angesehen, im Browser-Host
mit einem eigenen Datenordner (`AINALYXR_DATA`, `AINALYXR_PORT`), ohne etwas an ein
Modell zu senden, außer die Änderung betrifft genau das. Die Desktop-App wird nach
`pnpm run package` auf macOS geprüft.

Melde automatische Prüfungen, Prüfungen von Hand in der App und die Abnahme durch den
Maintainer getrennt. Eine grüne Suite macht das Produkt nicht brauchbar.

# Wo setzt die Prüfung Vorwissen voraus?

[English](../../en/engineering/pruefablauf.md) | [Deutsch](pruefablauf.md)

**Stufe 1 · Bestandsaufnahme bei `cb7c33e`.** Untersucht wurden Handbuch, deutsche
Oberflächentexte, Navigation, Prüffragen und Entscheidungslogik. Dies ist eine
Durchsicht aus Sicht von Entwicklern, die Code lesen können und zum ersten Mal
ein ganzes Projekt beurteilen. Es gab keinen beobachteten Nutzertest. Die
Fehlschlüsse sind plausible Risiken. Wie häufig sie vorkommen, ist unbekannt.
Die letzte Spalte beschreibt den gewünschten Lernerfolg im
[Konzept für die Prüfunterstützung](pruefunterstuetzung.md).

## Die wichtigsten Lücken

1. **Vor der ersten Sendung** nennt die App Empfänger, Material und mögliche
   Geheimnisse. Die Berechtigung, genau dieses Material weiterzugeben, muss der
   Prüfer außerhalb des Codes ermitteln. Bereits die Sichtung enthält Text.
2. **Bei der Auswahl des Maßstabs** kann eine einzige falsche Antwort ganze
   Prüfbereiche ausblenden. Bei S5 entfallen beispielsweise DS1 und DS3 bei
   „nein“. Eine spätere Erklärung an DS3 erreicht diesen Prüfer nie.
3. **Beim Urteil** können richtig zitierter Code, eine plausible Erklärung und
   ein belastbarer Nachweis ähnlich überzeugend aussehen. An TE3 ist die Lücke
   überprüfbar. Die Erfassung eines Testergebnisses wird angeboten, „erfüllt“
   verlangt heute keinen Eintrag. Das gilt auch für die zehn weiteren T-Punkte.
4. **Beim Abschluss** zählen begründete Ausnahmen und akzeptierte Restrisiken
   für die Regel. Der Prüfer muss den Unterschied zu nachgewiesener Erfüllung
   erklären und seine eigene Zuständigkeit kennen.

Die vorhandene Leiste führt bereits zum nächsten Arbeitsschritt. Die größte
Lücke liegt zwischen dem Aufrufen einer Seite und der begründeten Entscheidung
auf dieser Seite. Deshalb haben Entscheidungen über Versand, Umfang, Maßstab,
Urteil und Abschluss Vorrang vor zusätzlicher Navigation.

## Vom ersten Öffnen bis zur Weitergabe

Die Nummern dienen dem Nachschlagen. Dateien, Notizen und Prüfstände sind auch
zwischendurch zugänglich. Die Zeilen sind keine zusätzliche Pflichtreihenfolge.

### Einstieg und Rahmen

| Nr. | Was heute da ist | Möglicher Fehlschluss | Was der Prüfer anschließend können soll |
| --- | --- | --- | --- |
| 01 | Startseite, Handbuch, „Nächster Schritt“ | Wer alles durchklickt, hat ein Audit durchgeführt. | Prüfauftrag, eigene Zuständigkeit und Grenzen der statischen Prüfung in eigenen Worten nennen. |
| 02 | Agenten, Modellwahl und Einstellungen | Ein lokal installierter Client verarbeitet alles auf diesem Rechner. | Client, Modell, tatsächliches Ziel und erlaubte Datenarten unterscheiden. Unbekannte Konfiguration beim Betreiber erfragen. |
| 03 | Projektordner, gelesene Dateien, Leselücken, Git-Stand | Der geöffnete Ordner enthält das gesamte ausgelieferte System. | Auslieferungsumfang, fremde Teilprojekte, generierte Dateien und fehlende Betriebskonfiguration vergleichen. |
| 04 | Rahmen, eingebaute Lagen SN1–SN5, eigene Kataloge EN, „unbekannt“ | „Intern“ beschreibt alle erlaubten Verbindungen. | Nutzer, Systeme und erlaubte Wege mit dem Betrieb klären. Benennen, welche Aussage bei unbekannter Zielumgebung entfällt. |
| 05 | Position im Umgebungsbild und Abgleich mit Namen im Code | Kein roter Hinweis beweist, dass alle Wege erlaubt sind. | Einen beobachteten Weg mit einer konkreten Vorgabe vergleichen, indirekte oder unbekannte Wege ausweisen. |
| 06 | Bedrohungsannahme mit Erklärung der Folgen | Selbst beauftragte KI macht die Herkunft sämtlicher Beiträge sicher. | Herkunft, fremde Beiträge und Grenzen des eigenen Wissens benennen. S12 und die Wirkung auf NA3, SE4 und SC2 erklären. |
| 07 | Vorschau, Prompt, Schätzung, Modellgrenzen und Geheimnistreffer | Unter dem Tokenlimit und ohne Treffer darf alles versendet werden. | Material, Empfänger, Berechtigung und Kosten getrennt prüfen. Bei unklarer Erlaubnis lokal weiterarbeiten. |

### Umfang und Verständnis des Projekts

| Nr. | Was heute da ist | Möglicher Fehlschluss | Was der Prüfer anschließend können soll |
| --- | --- | --- | --- |
| 08 | Freiwillige Sichtung mit Struktur, Vorgabe- und Buildtexten | „Ohne Quelltext“ bedeutet „ohne vertrauliche Angaben“. | Dateinamen und Textauszüge vor dem ersten Aufruf prüfen, die Sichtung bei Bedarf auslassen. |
| 09 | Plan, Umfang, Werkzeuge, fremde Verzeichnisse, Warnung bei altem Plan | Ein vorgeschlagener Ausschluss ist fachlich unbedenklich. | An einem ausgeschlossenen Ordner begründen, ob er zum Produkt gehört. Folgen für Abdeckung und spätere Übernahme erklären. |
| 10 | Lagebild in Teilen, Zusammenfassungen, Grenzen je Lauf | Eine fertige Zusammenfassung umfasst automatisch alle Teile. | Ausstehende, verworfene, gestoppte und gekürzte Beiträge benennen. Vor Fortsetzung Grundlage und Restaufwand prüfen. |
| 11 | L1–L3 mit Zweck, Funktionen und Bestandteilen | Der beschriebene Zweck ist die verbindliche Anforderung. | Eine Funktion vom Soll über ihren Einstieg bis zu einer beobachteten Stelle verfolgen. |
| 12 | L4–L6 mit Bauform, Schichten, Komponenten und Importabgleich | Ein verbotener Import beweist einen Architekturfehler. | Schichtenregel, Modellzuordnung und echten Import einzeln prüfen. Grenzen der Sprachunterstützung benennen. |
| 13 | L7–L8 mit Beziehungen und Außenwirkungen | Alle zur Laufzeit möglichen Wege sind bekannt. | Einen Datenweg mit Eingabe, Übergängen, Ziel und fehlenden Abschnitten nachzeichnen. |
| 14 | Widersprüche, Markierungen, Arbeitsanweisungen | Ein KI-Vorschlag ist schon ein freigegebener Änderungsauftrag. | Aussage, Beleg und Relevanz trennen. Vor Weitergabe Gültigkeit, Kontext und enthaltene Auszüge prüfen. |
| 15 | Betrachter, Fundstelle, Dateikommentar, Notiz, Rückfrage | Eine zweite Erklärung an derselben Stelle ist eine unabhängige Bestätigung. | Tragweite des Zitats und fehlenden Kontext benennen. Notiz, KI-Rückfrage, Gegenprüfung und menschliche Klärung unterscheiden. |

### Einstufung und Maßstab

| Nr. | Was heute da ist | Möglicher Fehlschluss | Was der Prüfer anschließend können soll |
| --- | --- | --- | --- |
| 16 | S1–S3, Softwareart und Verbindungen | Eine Anwendung mit Oberfläche ist immer nur Client. | An einem Vorgang erklären, wer eine Verbindung beginnt und wer sie annimmt. Eingehende und ausgehende Wege getrennt prüfen. |
| 17 | S4–S5, Geheimnisse und dauerhafte Daten | Ohne Datenbank und Passwortfeld gibt es beides nicht. | Token, Protokolle, Dateien und lokale Ablagen berücksichtigen. Schutzbedürftige Daten und Zugangsdaten unterscheiden. Auswirkungen einer Verneinung prüfen. |
| 18 | S6–S8, Programmstarts, Nebenläufigkeit, Pakete | Ein Hintergrundauftrag ist für die Prüfung der Oberfläche irrelevant. | Prozesse, gleichzeitige Änderungen und Abhängigkeiten über Projektgrenzen hinweg verfolgen. Einen fehlenden Treffer begrenzen. |
| 19 | S9, S12 und S13 aus dem Rahmen | Beschreibung, Bedrohungsannahme und verbindlicher Katalog sind austauschbar. | Einsatzort, Annahme über die Herkunft und vereinbarte Regeln getrennt begründen. Widersprüche im Rahmen klären. |
| 20 | S10, vorläufige Zählung mit „normal“ | „Normal“ ist die geprüfte Empfehlung der App. | Folgen von Offenlegung, falschen Daten und Ausfall beschreiben. Vorgabe und Entscheidungsträger ermitteln. Rollen bei „hoch“ erklären. |
| 21 | S11, Herkunft des Solls | Ein überzeugendes KI-Dokument ist automatisch autorisiert. | Urheber, Auftrag und Annahme auseinanderhalten. Bei unbekannter Herkunft die Grenzen des Solls benennen. |
| 22 | Weitere Bedingungen zu Tests, Trennung, Ausschlüssen | Ein Testordner belegt wirksame Tests. Fehlende Schlüsselwörter schließen eine Vorgabe aus. | An Testinhalt und Originaltext prüfen, welche TE-Punkte, LY1 und UB3 gelten. |
| 23 | GD0, Auswahl der Markdown-Dateien, KI-Zerlegung und Zitatabgleich | Das längste Dokument oder die KI-Auswahl genügt als Maßstab. | Verbindliche Quelle und Fassung mit dem Auftraggeber klären, ausgelassene Anforderungen und Konflikte im Original suchen. |
| 24 | Art der Aussage, „tragend“, Streichung, Annahme und GD-Punkte | Irgendein Haken bei „tragend“ löst das Problem. | Fragen, bei welchem fehlenden Verhalten der Auftrag verfehlt wäre. Alle solchen Aussagen begründen, die Annahme vom Urteil über GD0 trennen. |

### Befund, Urteil und Entscheidung

| Nr. | Was heute da ist | Möglicher Fehlschluss | Was der Prüfer anschließend können soll |
| --- | --- | --- | --- |
| 25 | Punktplan, Pflichtgrund, Erfüllungskriterium und Belegart | Informierende Punkte sind belanglos. Jede Frage lässt sich durch KI erledigen. | Geltung, Pflicht und Belegweg getrennt erklären. Fachfragen auch außerhalb der Pflichtliste sichtbar halten. |
| 26 | Einzelprüfung, Runden und Dateigruppen | Keine Abweichung in einer Gruppe entlastet den ganzen Punkt. | Gesehene Dateien und offene Gruppen nennen. Übergänge zwischen Gruppen selbst nachvollziehen. |
| 27 | B-Nummern, Fundstellen, Annahmen, Gegenprüfung und Befundurteil | Ein verifiziertes Zitat bestätigt die Schlussfolgerung. Zwei Modelle können abstimmen. | Aussage und Gegenbeleg am selben Maßstab prüfen. Unklarheit von widerlegt, unerheblich und „braucht einen Test“ trennen. |
| 28 | Beleg von außen, Notizen und Testbedarf | Eine Testdatei, eine mündliche Zusage oder ein alter grüner Lauf genügen. | Quelle, Stand, Ergebnis, geprüften Bereich und Grenzen nennen. Den passenden Nachweis beim Verantwortlichen anfordern. |
| 29 | Sechs Punkturteile, automatischer Beleg und Sammelbestätigung | „Automatisch belegt“ bestätigt die Architektur. Ein geklärter Befund erledigt den Punkt. | Übrige Belege und offene Fragen prüfen. An MI2 erklären, was die gelesenen Importe abdecken. |
| 30 | „Nicht anwendbar“, „Restrisiko akzeptiert“ und Begründung | Fehlendes Fachwissen ist ein Grund für eine Ausnahme. | Entfallende Voraussetzung oder konkrete verbleibende Gefahr, Auswirkung und eigene Befugnis benennen. Im Zweifel offen lassen. |
| 31 | Freigaberegel, Rollenhinweis, „Darf“, „Darf nicht“, keine Entscheidung | Die erfüllte Regel ist eine betriebliche Freigabe. | Ergebnis, Reichweite, unbelegte Rollen, Ausnahmen und zuständige Freigabestelle getrennt angeben. |
| 32 | Prüfbogen, PDF, Text für den Agenten, ZIP, Löschen | Ein Export ohne vollständige Quelldateien ist frei weitergebbar. | Zitate, Notizen und andere sensible Inhalte je Ausgabe prüfen. Empfänger und benötigten Ausschnitt bestimmen. Löschen und Schließen unterscheiden. |

### Wiederaufnahme und Folgeprüfung

| Nr. | Was heute da ist | Möglicher Fehlschluss | Was der Prüfer anschließend können soll |
| --- | --- | --- | --- |
| 33 | „Stand“, letzter gespeicherter Besuch, Projekt- und Notizkonflikte | „Geändert“ bezieht sich auf die letzte Freigabe. | Vergleichsdatum und fehlende Vergleichsbasis erkennen. Bei Konflikten den Entwurf sichern und den fremden Stand prüfen. |
| 34 | Benannte und automatische Prüfstände, Datei- und Zeilenvergleich | Ein Prüfstand enthält jeden alten Quelltext und alle laufenden Antworten. | Prüfstand mit Lücken lesen. Frühere Zeilen nur bei passendem Inhalt aus Git oder Vergleichsordner heranziehen. |
| 35 | Zuordnung, Nachprüfung, Rückfall, bestätigte Behebung | Ein verschwundener Treffer ist behoben. Ein ähnlicher ist derselbe. | Identität und Beobachtung trennen, Suche und Grenzen dokumentieren. Behebung mit aktuellem Beleg begründen und Punkt neu beurteilen. |
| 36 | Laufender Durchgang, historischer Abschluss, aktueller Stand | Die frühere Entscheidung gilt automatisch wieder. | Weitergeltende Urteile prüfen. Historisches Ergebnis, heutigen Klärungsbedarf und ausstehende neue Entscheidung getrennt berichten. |

## Vorwissen im Katalog

Diese Übersicht ordnet den [Katalogregeln](katalog.md) die vorausgesetzten
Fähigkeiten zu. Es geht um Lernbedarf. Die Beispiele für Belege sind weder
neue Erfüllungskriterien noch der ausgearbeitete Inhalt einzelner Hilfen.

| Punkte | Was man unterscheiden oder nachvollziehen muss | Geeigneter Ausgangspunkt bei Unsicherheit |
| --- | --- | --- |
| GD0, GD1 … | Auftrag, akzeptierter Maßstab, Umsetzung und ausgeschlossene Anforderungen | Verantwortliche Person für den Auftrag und Originalfassung |
| CX1, CX2 | Nutzer und Nachbarn, erlaubte und beobachtete Kommunikation in beiden Richtungen | Systemkontext und Betreiber |
| MA1, MA2 | Bauform, Kopplung und Abhängigkeit von anderen Diensten | Architekturvorgabe und ein konkreter Vorgang |
| MI1, MI2, MI3 | Zuständigkeit, Abhängigkeitsrichtung, Kreis und öffentlich genutzte Schnittstelle | Baustein mit Aufrufern und tatsächlichen Importen |
| NA1, NA2, NA3 | Verantwortung einer Funktion, Reichweite eines Werkzeugs und indirekte Aufrufe | Lesbare Aufgabe, Analyseprotokoll und bekannte Einstiege |
| LY1, LY2 | Verlangte Trennung und tatsächlich umgangene Schnittstelle | Schichtenregel und Aufrufweg |
| DS1, DS2, DS3 | Ablagen, Schutz, Aufbewahrung und tatsächliche Entfernung aller betroffenen Kopien | Datenverantwortliche, Betrieb, Regel und Nachweis |
| DF1, DF2, DF3 | Herkunft, Verarbeitung, Ziel, Eingabeprüfung und unbeabsichtigte Ausgaben | Ein Datenfeld durch Erfolgs- und Fehlerweg verfolgen |
| RE1, RE2, RE3, RE4, RE5 | Ausfall, Fehlerbehandlung, Gleichzeitigkeit, Grenzen, Start und Ende | Erwarteter Zustand vor und nach einer Störung, externe Testergebnisse |
| SE1, SE2, SE3, SE4 | Identität, Berechtigung, Vertrauenswechsel, Verfahrenswahl und riskante Operationen | Zugriffsregel, konkrete Durchsetzung und Fachprüfung durch Anwendungssicherheit |
| SC1, SC2, SC3 | Bedarf eines Pakets, tatsächlich bezogene Version und datierter Schwachstellenabgleich | Paketverzeichnis, festgelegte Version und externer Abgleich für diesen Stand |
| TE1, TE2, TE3, TE4, TE5, TE6 | Zuordnung, Aussagekraft, Lauf, Messung, Fehlererkennung und Grenzfälle | Anforderung, erwartetes Ergebnis und Testbericht mit Stand |
| UB1, UB2, UB3 | Fehlende Rückführung auf den Auftrag, zusätzliche Fähigkeit und ausdrücklich verbotenes Verhalten | Vom Code zurück zum angenommenen Soll gehen |
| DO1, DO2 | Fehlende Beschreibung und unzutreffendes Versprechen | Produkt und Dokumentation in beiden Richtungen vergleichen |
| SN1, SN2, SN3, SN4, SN5, EN … | Netzverzicht, Eingänge, erlaubte Ziele, Anmeldung, Transport und eigene Umgebungsregeln | Verantwortlicher für die konkrete Umgebung und gültige Katalogfassung |

**Querschnitt Compliance.** SC3 betrifft bekannte Schwachstellen hoher Schwere.
Lizenzfragen, organisatorische Freigaben und verbindliche Löschfristen brauchen
eine benannte Quelle und Zuständigkeit. Ein allgemeiner Hinweis erzeugt keine
zusätzliche Katalogpflicht. Wo ein Maßstab fehlt, ist die Reichweite der Prüfung
zu benennen.

## Nachvollziehbarkeit der Bestandsaufnahme

| Zeilen | Nachlesbare Grundlage |
| --- | --- |
| 01–07 | [Navigation](../../../apps/ui/src/app/next.ts), [Rahmen](../../../apps/ui/src/app/frame.component.ts), [Modell und Daten](../modelle-und-datenschutz.md), Entscheidungen 20, 23, 28, 58, 71, 105 |
| 08–15 | [Handbuch](../handbuch.md), [Lagebild](../../../apps/ui/src/app/overview.component.ts), Entscheidungen 54, 62, 89–91, 93, 99, 101–102 |
| 16–24 | [Einstufung](../../../packages/core/src/classification.ts), [Hinweise zu „tragend“](../../../apps/ui/src/app/i18n/de/split.ts), Entscheidungen 24, 69, 83, 86, 100 |
| 25–31 | [Fragen und Kriterien](../../../packages/core/src/texts/de/review.ts), [Punktseite](../../../apps/ui/src/app/review.component.ts) und [Urteilslogik](../../../packages/core/src/review.ts), Entscheidungen 36, 67, 87, 92, 98 |
| 32–36 | [Prüfstände und Befundverlauf](pruefstaende.md), [Abhängigkeiten](abhaengigkeitsmatrix.md), Entscheidungen 31, 33, 75, 81, 94–97, 103–104 |

Die Nummern verweisen auf das [Entscheidungsprotokoll](entscheidungen.md).
Für Zeile 28 lassen sich die Liste der T-Punkte, die Anzeige von `p.outside`,
die Bedingung am Knopf für „erfüllt“ und der Zweig für `verdict` in
`changedReview` vergleichen. Ein fehlender Eintrag lässt offen, ob ein Prüfer
außerhalb der App tatsächlich einen Test gesehen hat.

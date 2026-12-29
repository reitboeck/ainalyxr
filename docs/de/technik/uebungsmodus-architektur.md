# Architektur für Übungsprojekte und Urteilshilfen

[English](../../en/engineering/uebungsmodus-architektur.md) | [Deutsch](uebungsmodus-architektur.md)

**Entwurf vom 27.12.2026. Stufe B ist in echten Projekten umgesetzt.** Grundlage sind das
[Fachkonzept](uebungsmodus.md), die [Architektur](architektur.md) und die
[Abhängigkeitsmatrix](abhaengigkeitsmatrix.md). Die Namen künftiger Bausteine
bezeichnen Aufgaben. Sie legen weder neue Pakete noch API-Pfade fest.

Der [Prüfweg der Werkstatt](werkstatt/pruefweg.md) beschreibt den freiwilligen Einstieg nach Entscheidung 123. Kranich ist seit Entscheidung 120 als getrennte Vertiefung verfügbar. Die vollständige Werkstatt ist ein Entwurf.

[Entscheidung 114](entscheidungen.md#114-übungsmodus-und-urteilshilfen) legt den Rahmen fest.
[Entscheidung 115](entscheidungen.md#115-werkstattauftrag-der-stufe-a) gilt für das Material der Stufe A.
Sitzungswechsel, technische Aufteilung und Abnahmestufen bleiben Vorschläge.

## Wo das heutige System hilft und wo die Trennung nötig ist

| Beobachtung im Bestand | Konsequenz für den Entwurf |
| --- | --- |
| [Application](../../../apps/service/src/application.ts) hält das offene Projekt, Anbindungen und laufende Arbeiten. [openSession](../../../apps/service/src/project-session.ts) löst einen echten Ordner auf. | Ein Übungsfall ist eine eigene Sitzung mit begrenzten Fähigkeiten. Ein erfundener Ordnername oder eine ausgeblendete Schaltfläche reichen zur Trennung nicht. |
| [ProjectClassification](../../../apps/service/src/project-classification.ts) liefert ohne Lagebild keine Einstufung. | Für jeden vollständig spielbaren Weg ein vollständiges, geprüftes Lagebild vorsehen. Freie Abweichungen können eine erklärte Lücke erzeugen. |
| [StoredRun](../../../packages/core/src/call-contract.ts) beschreibt einen Modelllauf mit Modell, Dauer und Verbrauch. Der [Testclient](../../../apps/service/test/stand-in.mjs) ist ein ausführbarer Testhelfer. | Ein vorbereitetes Lehrbeispiel hat seine eigene Herkunft. Weder einen Modelllauf mit erfundenem Verbrauch erzeugen noch den Testclient ausliefern. |
| [Review](../../../packages/core/src/review.ts) bildet aus Material und Nutzerentscheidungen Plan, Befunde, Urteile, Gültigkeit und Regel. Die [Historie](../../../apps/service/src/project-history.ts) speichert Änderung und Prüfstand gemeinsam. | Dieselben fachlichen Funktionen verwenden. Fallautor und Musterprüfung erhalten keinen Weg, den Regelwert zu setzen. |
| Der Kern nimmt bereits einen Urteilsgrund an. [Prüfbogen](../../../apps/ui/src/app/review.ts) und [Bericht](../../../apps/ui/src/app/report.component.ts) verwenden ihn. | Der Entwurf braucht eine eigene, private Lebensdauer. Wer den Grund bewusst speichert, sieht vorher den tatsächlich übernommenen Text und die Ausgabegrenzen. |

## Schnitt durch die vier Pakete

| Ort | Gemeinsame Aufgabe | Nur für Übungen |
| --- | --- | --- |
| `packages/core` | Vorhandene Klassifikation, Auswahl, GD0, Belegarten, Befund- und Punkturteile, Testbelege, Klärungen, Gültigkeit, Regel und Entscheidung. Ergänzend aus bestehenden Ergebnissen sachliche Hinweise mit Bezug und Wirkung ableiten. | Form und Vollständigkeit des Falls prüfen, Variante und angefragtes Material vergleichen, passende Referenz zum Vergleich ermitteln. Kein Dateisystem, keine UI und keine automatische Benotung. |
| `apps/service` | Aus Projektmaterial eine fachliche Eingabe bilden. Eingaben und Stand vor jeder Änderung prüfen. | Fall aus dem ausgelieferten Bestand laden, Dateien als Text bereitstellen, vorbereitete Antworten auswählen, Änderungen im eigenen Speicher veröffentlichen und die Übungssicht erzeugen. |
| `apps/ui` | Bestehende Leiste, Frage, Betrachter, Sachfragen, Testbelege und Abschlussansicht wiederverwenden. Denkanstöße und Entwürfe am richtigen Bezug halten. | Fallauswahl, sichtbare Kennzeichnung, lokale Vorschau, Anforderung weiterer Unterlagen, Gegenüberstellung mit dem Muster und getrennte Verwaltung der Versuche. |
| `apps/desktop` und lokaler Webhost | Dieselben fachlichen Aufträge und Prüfungen über die vorhandenen geprüften Kanäle. | Den Zugriff auf die Übung auf erlaubte Fähigkeiten beschränken. Keine neuen Netzwerkports, Systemrechte oder beliebigen Dateidialoge für Übungen. |

**Empfehlung.** Zuerst eine eigene Sitzung im selben Fenster mit bewusstem
Wechsel vorsehen. Die normale Projektansicht und die Übungsansicht benutzen
gemeinsame Bedienkomponenten. Der Dienst wählt den zulässigen Bearbeitungsweg
anhand der gebundenen Sitzung. Eine reine UI-Simulation würde zentrale
Belegregeln duplizieren. Ein Sonderfall im Modellclient würde bereits zu
spät greifen und echte Aufrufhistorie, Kosten und Projektzustand vermischen.

### Grenze beim Wechsel

1. Beim Öffnen der Übung das bisherige Projekt mit seinen Entwürfen,
   Schreibvorgängen und laufenden Aufträgen erhalten. Die Übung kann
   keinen davon übernehmen, abbrechen oder freigeben. Der Wechsel ist
   auch bei laufender Arbeit möglich (Entscheidung 120).
2. Nur eine ausgelieferte Fallkennung, Fassung, Variante und Sprache
   auswählen. Der Dienst prüft das vollständige Material und gegebenenfalls
   den bisherigen Versuch vor dem Umschalten. Fehler lassen die bisherige
   Sitzung unverändert. Kein Zugriff über einen Pfad des Aufrufers.
3. Neue Sitzungskennung vergeben. Alle Lese- und Schreibaufträge,
   Rücksprünge, Entwürfe und verspäteten Antworten auf Modus, Sitzung
   und Fall bzw. Projekt beziehen. Wechsel und erneutes Öffnen desselben
   Falls lösen die alte Bindung. Ablehnung auch bei gleichen Punkt-IDs.
4. Im Übungsbetrieb die normale Agentenabfrage, Hintergrundabfragen,
   automatische Wiederaufnahme und Modellwahl aussetzen. Der Dienst
   lehnt aus dieser Sitzung auch direkte Anforderungen für echte
   Projektpfade, Git, Modellaufrufe, Geheimnisfreigaben, laufende Aufträge,
   Übergabetexte und Projektverwaltung ab. Eine Übung darf kein echtes
   Projekt öffnen oder überschreiben. Der explizite Rückweg beendet
   zuerst die Sitzung. Andere Fenster behalten ihren Arbeitskontext.
5. Die Übung verbraucht weder den Einstieg beim ersten echten Projekt
   noch ändert sie Projektliste, Besuchsvergleich, Sprache eines realen
   Projekts, Modellwahl, Kontingent oder Kosten. Beim Rückweg reale Daten
   frisch lesen. Den zuvor geöffneten Stand bei Konflikten kenntlich machen.

Die Startlogik des heutigen Dienstes kann unabhängig von einer Übung
bereits Clients suchen. Die Umsetzung muss den Übungseinstieg vor
sitzungsspezifischen Abfragen trennen. Die Zusage „kein Versand aus der
Übung“ schließt Anfragen an lokale Modelle ein. Andere unabhängige
Sitzungen laufen unter ihren eigenen Regeln.

## Was ein Fall enthält

| Bestandteil | Inhalt und Bindung |
| --- | --- |
| Fallbeschreibung | Feste Kennung, Fassung, Variante, Sprache, kompatible Katalog- und Materialfassung, fiktiver Auftrag, verfügbare Auskünfte und Lernziele. In beiden Sprachen derselbe fachliche Fall. |
| Lesebestand | Relative eindeutige Pfade, Text, Dateihash und ausdrücklich benannte Leselücken. Keine echten Projektdaten, Links, ausführbaren Fallskripte, Clientprofile oder frei ladbaren Fremdpakete. |
| Ausgangslage | Rahmeninformationen, Vorgaben, Umgebung und Quellen, aus denen der Nutzer Entscheidungen treffen kann. Keine vorab bestätigten Antworten, Belegbewertungen, Nutzerurteile oder Freigaben. |
| Vorbereitete Aussagen | Art der Frage, tatsächlich vorausgesetzte Materialien, Geltungsbereich, vollständige Antwort, Herkunft und Fassung. Plausible Fehlinterpretationen sind ausdrücklich verfasst. Die Form bleibt gültig. |
| Externe Unterlagen | Auskunft, Prüfbericht oder Gegenbeispiel mit Quelle, Stand und abgedecktem Bereich. Das Lesen bestätigt weder die Standzuordnung noch die Tragfähigkeit. |
| Musterprüfung | Getrennte Referenz je Variante und Prüfgegenstand, Belegstellen, vertretbare Begründungen, Gegenbeispiele und Grenzen. Eine Handlungsfolge dient der redaktionellen Kontrolle. Sie wird nie als Versuch eingespielt. |
| Versuch | Eigene Kennung, gebundene Fallfassung, Variante und Sprache, Revision, eigene Eingaben, ausdrücklich geöffnete vorbereitete Aussagen, fachliche Änderungen und Prüfstände. Keine fremden Projektdaten oder verdeckte Erfassung des Leseverhaltens. |

Der Dienst ermittelt Fakten wie Importbeziehungen aus den gelieferten
Dateitexten über dieselbe Auswertung wie im Projekt. Die Redaktion darf
fehlende Fakten nicht in die Eingabe schreiben, um ein erwünschtes Kreuz
zu erzeugen. Ein Protokoll im Fall ist eine erfundene externe Quelle. Die
App führt auch im Übungsmodus weder Code noch Tests des Falls aus.

### Voraussetzung für die Veröffentlichung eines Falls

Jede Sprache wird für sich geprüft. Referenzen auf Dateien, Bereiche,
Anforderungen, Fragen und Testergebnisse müssen eindeutig sein. Texte und
Antworten werden als Text dargestellt. Unlesbares, unvollständiges oder
widersprüchlich zugeordnetes Material sperrt die betroffene Fallfassung
als Ganzes. Für die Übung absichtlich fehlende Belege oder unzureichende
Schlussfolgerungen gehören zur beschriebenen Situation. Sie sind von
einer beschädigten Falllieferung zu unterscheiden. Fehler bei einer
Sprache dürfen nicht still auf die andere umschalten.

Pro unterstützter Variante benötigt die Redaktion einen vollständigen Weg
vom Einstieg zur Entscheidung und eine Bestandsliste aller geltenden
Pflichtpunkte mit zugehörigem Material oder erklärter Lücke. Ein unabhängiger
zweiter Durchgang verändert mindestens eine Voraussetzung. Der Vergleich
muss den Unterschied zeigen. Ein neuer Katalog erhält eine erneute fachliche
Gegenprüfung, bevor der Fall damit als vollständig spielbar gilt.

## Von der Auswahl zur vorbereiteten Antwort

1. **Vorschau lokal bilden.** Dieselbe Auswahl wie für den jeweiligen
   Prüfauftrag herleiten. Den hypothetischen Empfänger als Bestandteil
   des Falls kennzeichnen. „Übung · nichts wird versendet“ bleibt sichtbar.
   Die Übungsaktion heißt etwa „Vorbereitete Aussage anzeigen“. Keine
   realen Zugangsdaten, Modellkosten oder Messwerte verwenden.
2. **Weitergabe im Fall prüfen.** Bei ungeklärter oder verneinter Freigabe
   des betreffenden Materials die simulierte Übergabe unterbinden. Der Weg
   zur Sachfrage, zu einer angebotenen Auskunft und zum lokalen Lesen
   bleibt offen. Eine Regeländerung ist eine begründete Handlung des
   Lernenden. Keine Freigabe aus der Musterprüfung übernehmen.
3. **Passung ermitteln.** Je nach Aufrufart die wirksamen Eingaben aus
   Vorschau und Aufbereitung vergleichen. Dazu zählen Fallfassung, Sprache,
   Frageform und Promptfassung, Dateiauswahl und Hashes, tatsächlich
   enthaltene Auszüge, Kürzungen, Auswahlhinweise, Gruppen, angenommene
   Vorgaben, relevanter Maßstab und mitgegebene frühere Aussagen.
   Eine private Notiz oder ein unbeteiligter Punkt ändert die Passung nicht.
   Sitzung und Revision schützen den Zugriff gesondert. Sie machen die
   redaktionelle Antwort nicht an einem zufälligen Zeitstempel fest.
4. **Prüfen und übernehmen.** Erst nach ausdrücklicher lokaler Auswahl
   die Antwort mit den bestehenden Form- und Fundstellenprüfungen lesen.
   Nur die gerade gezeigte Variante darf übernommen werden. Stand vor
   der Veröffentlichung erneut prüfen. Eine abgeschnittene, fehlerhafte
   oder unvollständige Antwort als Ganzes verwerfen. Das unveränderte
   Ausgangsmaterial des Falls bleibt für die Fehlerklärung erhalten.
   Keine Ergänzung durch ein Modell oder den Mustertext.
5. **Herkunft anzeigen.** „Vorbereitete KI-Aussage der Übung“ bleibt auch
   bei Befund, Gegenprüfung und Prüfbogen erkennbar. Ein passendes Zitat
   belegt weiterhin nur das Zitat. „Kein passendes Beispiel“ und „keine
   Abweichung gemeldet“ sind verschiedene Zustände.

| Abweichung | Zulässige Fortsetzung |
| --- | --- |
| Unpassende Sichtung | Die eigene Auswahl behalten. Ein vorhandenes passendes Gesamtbild kann über den normalen Weg ohne Sichtung angefordert werden. |
| Geänderter Umfang ohne passendes Lagebild | Erklären, welche Auswahl abweicht. Dateien und Auskünfte bleiben zugänglich. Zur vorgesehenen Auswahl zurückführen, Änderungen vor Übernahme zeigen und bestätigen lassen. Die Einstufung wartet auf eine gültige Grundlage. |
| Einzelner Teil fehlt | Die anderen Ergebnisse bleiben einzeln einsehbar. Keine Zusammenfassung aus einer unvollständigen Menge. |
| Vorbereitete Punktprüfung fehlt | Punkt nach den geltenden Belegregeln selbst prüfen. Fehlende Modellantwort ausweisen. Kein automatischer Befund und kein positives Urteil. |
| Andere freie Rückfrage oder geänderte Fallvorgabe | Nur explizit angebotene, passende Auskünfte abrufen. Eine freie Frage kann offenbleiben. Keine Zuordnung anhand ähnlicher Wörter. |
| Neue Fassung beim Fortsetzen | Bestehende Bindung beibehalten. Ist die alte Fassung nicht mehr verfügbar, den Versuch als nicht fortsetzbar kennzeichnen und einen neuen anbieten. Kein stilles Umschreiben. |

### Vergleich mit der Musterprüfung

Der Vergleich liest den eigenen Prüfplan und die Referenz unabhängig
voneinander. Er liefert zuerst Unterschiede der Annahmen und des Umfangs,
danach vergleichbare Belege und erst dann Urteile und Gründe. Für jede
Zuordnung sind Variante, Bezug, Geltung, konkretes Kriterium und maßgebliche
Grundlage zu vergleichen. Bei GD und EN zusätzlich die Herkunft der
Aussage bzw. die konkrete Katalogregel. Gleicher Titel oder dieselbe lokal
vergebene GD-Nummer genügt nie.

- **Anderer Prüfplan.** S5 ist verneint, die Referenz enthält DS3. „Bei
  deiner Einstufung entfällt DS3. Prüfe, wie lange die Datei bestehen
  bleibt.“ Kein fehlgeschlagener Punkt und kein automatisches Umstellen.
- **Gleicher Maßstab, andere Beleglage.** Die Referenz kennt die Auskunft
  des Betriebs, der Versuch noch nicht. Den Unterschied nennen. Die
  Auskunft wird erst über den normalen Fallweg Teil des eigenen Materials.
- **Vergleichbar.** Eigenen Schluss, Muster, tragende Beobachtung,
  Gegenprobe, begründbare Alternativen und verbleibende Grenzen nebeneinander
  zeigen. Unterschiedliche Urteile sind kein automatischer Fehler.
  Ohne eigenen Versuch nur das ausdrücklich angeforderte Beispiel zeigen.
- **Ungeklärt.** Bei fehlender eindeutiger Bindung keinen Direktvergleich
  erzeugen. Freitext, Risikoabwägung und Zuständigkeit bleiben menschlich
  zu beurteilen.

Kein Kopieren ins Urteil per Aktion, keine Berechnung einer Trefferquote,
kein Eintrag über das Lesen der Lösung. Eine Lösung ist eine lokal
getrennte didaktische Ansicht. Bei mitgeliefertem Material ist das keine
Prüfung mit geheim gehaltenem Lösungsschlüssel.

## Urteilshilfe im echten Projekt

[Entscheidung 116](entscheidungen.md#116-freiwillige-urteilshilfe-und-durchsicht)
gilt für die gemeinsame Urteilshilfe. Die [Komponente](../../../apps/ui/src/app/verdict-help.component.ts)
verwendet für Punkt, Befund und Abschluss denselben [Entwurfsspeicher](../../../apps/ui/src/app/verdict-help.ts).
Dieser ist an das App-Fenster gebunden. Beim erfolgreichen Projektwechsel
wird er geleert. Bei einem Konflikt fordert die App den aktuellen Stand an.
Vor der Übernahme vergleicht sie Projekt, Revision und Grundlage erneut.
An den Dienst gehen nur die für das Urteil vorgesehenen Felder. Nach einer
erfolgreichen Übernahme bleibt der private Text im Fenster. Die
[Durchsicht](../../../apps/ui/src/app/closing-check.ts) nutzt die aktuelle
Sperrliste und für Sachfragen die bestehende Ausgabe des Prüfbogens.

**Entwurf.** Nur im offenen Fenster und getrennt nach Sitzung,
Prüfgegenstand, Typ des Urteils und Ausgangsstand. Ein Punkt, ein Befund
und ein Abschluss können dieselbe sichtbare Kennung in verschiedenen
Kontexten haben. Eine Änderung am Kontext verhindert automatisches
Weiterverwenden. Vor dem Verwerfen warnen. Kein automatisches Mitschreiben
in Notizen, Protokoll, Nutzungsdaten, Anfrage, Bericht oder ZIP.

**Übernahme.** Die Person kann einen eigenen, berichtsfähigen Text
formulieren. Keine privaten Quellen, Auskünfte oder Testtexte vorausfüllen.
Vorher den vollständigen Zieltext, den Bezug und die Folgen für Bericht,
ZIP und einen möglichen Abschluss zeigen. Nur bei ausdrücklicher Bestätigung
gemeinsam mit dem jeweiligen Urteil im regulären Schreibweg speichern.
Die bestehende Grenze von 1.000 Zeichen für Urteilsgründe beachten.
Bei Überschreitung den Entwurf erhalten und Kürzung dem Nutzer überlassen.
„Offen“ bleibt ohne gespeichertes Punkturteil. Für eine zu klärende Lücke
gibt es die bestehende Sachfrage mit eigenem Übernahmeschritt.

**Gültigkeit.** Ein geänderter Punkt- oder Befundgrund erfordert ein
erneutes Urteil mit Standprüfung und überholt einen bestehenden Abschluss. Kein stilles Ändern alter Stände. Bei unveränderter bloßer
Ansicht nichts schreiben. Ein ausdrücklich erneuertes, überholtes Urteil
muss selbst bei gleichem Wortlaut neu geprüft werden. Der Dienst kontrolliert
Projekt, Revision, Grundlage und Operation. Bei Konflikten bleibt der
Entwurf zur erneuten Prüfung erhalten. Keine Umdeutung alter leerer Gründe.
Bestehende Pflichtgründe, Sperren, Sammelbestätigung und Beleganforderungen
bleiben im Kern. Eine freiwillige Begründung ersetzt keinen Testbeleg.

**Hinweise vor Abschluss.** Aus der aktuellen Sicht des Kerns, dem
Sachfragen- und Belegstatus sowie den bereits ermittelten Lücken rein
lesend ableiten. Je Hinweis Herkunft, Ziel, Wirkung, Stand und mögliche
Handlung liefern. Die UI übersetzt und führt zurück. Keine zweite
Freigaberegel, kein persistiertes Qualitätsmerkmal, keine Deutung privater
Texte. Bei einem früheren Prüfstand keine heutigen Lücken in damalige
Urteile hineinrechnen. Nur der bestehende Ausgabeweg entscheidet, welche
Fragetexte heute sichtbar sein dürfen.

## Speichern und Wiederaufnehmen

Übungsversuche werden lokal getrennt von echten Projekten gespeichert. Das Fallmaterial ist unveränderlich. Ein Versuch
verweist darauf und speichert nur bewusst übernommene Arbeit sowie die
zugehörigen Stände. Jeder Schreibvorgang bindet Versuch, Revision,
Grundlage und Operation. Bei Absturz bleibt der letzte vollständig
veröffentlichte Stand erhalten. Eine beschädigte Speicherung bleibt
unverändert und wird mit einer konkreten Meldung abgelehnt. Ein zweites
Fenster darf eine jüngere Änderung weder überschreiben noch löschen.

„Neu versuchen“ legt einen anderen Versuch an. „Fortsetzen“ öffnet den
ausgewählten Stand. „Löschen“ benennt Versuch und Folgen und entfernt nach
Bestätigung nur dessen Daten. Der gelieferte Fall, andere Versuche und
reale Projekte bleiben erhalten. Keine Übernahme zwischen den Modi,
kein Eintrag im echten Projekt-ZIP. Der gekennzeichnete Übungsprüfbogen
bleibt in der App. PDF und ZIP sind für Übungen vorerst ausgeschlossen.
Die Grenze gilt auch für Drucken, Zwischenablageaktionen der App und
Menübefehle. Einen später erlaubten PDF-Ausgang separat spezifizieren.

## Umsetzungsreihenfolge und Abnahme

| Stufe als Vorschlag | Nachweis vor dem nächsten Schritt |
| --- | --- |
| A · [Fachliche Referenz](werkstatt/redaktion.md) | Werkstatt, Gegenprobe, Materialliste und differenzierte Auflösung in beiden Sprachen gegen den Katalog lesen. Für jedes erwartete Urteil den Beleg und seine Grenzen zeigen. |
| B · Gemeinsame Urteilshilfe | Identische Ausgangsdaten ergeben mit ein- und ausgeblendeter Hilfe dieselben Urteile und dieselbe Regel. Entwurf verwerfen, bewusst übernehmen, Konflikt und erneutes Urteil nach Abschluss getrennt prüfen. |
| C · Getrennter Übungsweg | Öffnen, Wechsel, fehlende Fallfassung, Fortsetzen und Löschen mit zwei Fenstern. Direkte unzulässige Aufträge über Webhost und IPC ablehnen. Kein Start eines Clients, kein Zugriff auf Projektdateien und keine echten Kosten durch Übungen. |
| D · Vollständige Werkstatt | Vorschau, S5, GD0, Belege, fehlender Teil, veränderte Auswahl, fremder Prüfstand, sinnvoll offenes Urteil, negative und positive Abschlussvariante, Rücksprung und Mustervergleich über die Oberfläche in beiden Sprachen prüfen. |
| E · Übertragung | Dokumentenverarbeitung und Bestellsystem mit eigenen Belegen prüfen. Eine ungeübte Person löst eine neue Variante. Beobachtungen und Deutungen getrennt auswerten. |

Für die positive Abschlussvariante müssen eigenständige, passende Unterlagen
alle geltenden Pflichten tragen. Ein anderer Teststand oder bloßes Entfernen
einer Fehlermeldung reicht nicht. Eine Übung mit offener Sachfrage darf
nicht über den Vergleich geschlossen werden. Nach einem Wechsel vom echten
Projekt in die Übung und zurück müssen der unveränderte Projektverlauf
und der unveränderte Bericht nachweisbar sein, sofern keine unabhängige
Änderung im echten Projekt erfolgt ist.

**Abnahmegrenze.** Die [Tests zu Stufe B](tests.md#urteilshilfe) betreffen echte Projekte. Die [Abnahme von Kranich](kranich-pruefung.md) belegt keinen vollständigen Werkstattabschluss. Dieser und die reguläre Erprobung nach Entscheidung 123 stehen aus.

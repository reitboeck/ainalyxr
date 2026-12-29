# Architektur der Prüfunterstützung

[English](../../en/engineering/pruefunterstuetzung-architektur.md) | [Deutsch](pruefunterstuetzung-architektur.md)

**Stufe 4 · Architekturentwurf vom 26.12.2026 · Arbeitspakete A bis D umgesetzt.**
Die Produktregeln stehen in den [Entscheidungen 106 bis 112](entscheidungen.md#106-fachliche-unterstützung-beim-prüfen).
Die vorgeschlagenen Ansichten, Datenstrukturen, Schnittstellen und Bauabschnitte
sind technische Entwurfsentscheidungen zur Diskussion. Die
[heutige Architektur](architektur.md) bleibt der Bezug für den Iststand bei
`cb7c33e`.

[Vorwissen im Ablauf](pruefablauf.md) · [Lehrkonzept](pruefunterstuetzung.md) ·
[Fünf Beispiele](pruefbeispiele.md) · [Abnahmefälle](#abnahmefälle)

## Arbeitspaket A im Produkt

[Themen und Zuordnung](../../../apps/ui/src/app/point-help.ts) verbinden MI3,
SE2, DS3, RE1 und UB2 über die genaue Kennung mit der [Hilfe am Punkt](../../../apps/ui/src/app/point-help.component.ts).
Die App bündelt je Sprache die Beispieldatei. Handbuch und Prüfpunkt verwenden
denselben [Lesebereich](../../../apps/ui/src/app/lesson.component.ts) mit
getrennt aufklappbarer Auflösung. Der Katalog im Projekt bleibt maßgeblich.

„Anwenden“ ergänzt die vorhandenen Fakten, KI-Aussagen und Belege durch einen
Prüfweg und eine Suche in den Textdateien im Umfang. Der schreibgeschützte
Betrachter öffnet sich über dem Formular. Der Dienst vergleicht bei
`POST /api/reading-place` Projektpfad, Dateipfad und SHA-256 des geöffneten
Stands mit der angeforderten Fassung und liest die Datei zum Vergleich neu.
Beim Rücksprung prüft er die ursprüngliche Stelle erneut (`checkOnly`).
Bei Abweichung bleibt der alte Bezug sichtbar. Das erneute Öffnen des Projekts
bleibt eine eigene Aktion. Es gibt keine laufende Überwachung der Datei.

Die Hilfe hält Leseposition und Eingaben im offenen Fenster. Vor einem Wechsel
vom Handbuch auf eine andere Arbeitsseite weist sie auf ungesicherte Eingaben
hin. Interview und Klärung gehören zu C. Die Testbelege gehören zu D.

### Prüfung aus Sicht eines Einsteigers

Redaktioneller Durchgang für jemanden, der Code lesen kann. Je Thema zuerst
ohne Auflösung die Handlung suchen, dann den naheliegenden Fehlschluss an
einem Gegenbeispiel prüfen. Die letzte Spalte enthält neue Aufgaben für eine
spätere Erprobung. Es liegen keine Beobachtungen mit Testpersonen vor.

| Thema | Einstiegshürde und Änderung | Woran zeigt sich die Übertragung? |
| --- | --- | --- |
| MI3 | Der Zweck der L7-Verbindung erschien als weiterer Baustein. Endpunkte und Zweck sind jetzt getrennt. „Benutzt von“ führt zu Importen. Der Aufruf ist im Code zu suchen. | Ein einzelner Aufruf übergibt eine Liste interner Spalten. Der Leser zeigt, wer beim Umbenennen einer Spalte mitgeändert werden müsste. |
| SE2 | Die Anmeldung allein kann überzeugen. Der Prüfweg trennt Identität, Recht am konkreten Datensatz und Entscheidung vor der Änderung. | Für einen Sammelimport benennt der Leser, wem der Dienst die Gruppenzugehörigkeit glaubt und was bei fehlender Bestätigung offen bleibt. |
| DS3 | Ein leerer Suchtreffer kann eine Löschung vortäuschen. Die Hilfe fragt nach Fristbeginn und tatsächlich geprüften Kopien. | Der Test prüft die Hauptablage. Der Leser benennt den fehlenden Nachweis für das Archiv, ohne die Beispielfrist zu übernehmen. |
| RE1 | Eine fehlende Antwort kann wie eine Ablehnung wirken. Die Hilfe trennt Ablehnung, Nichterreichbarkeit und ungewissen Ausgang. | Nach einem Neustart wird erneut gesendet. Der Leser verlangt das Ergebnis auf beiden Seiten einschließlich möglicher Doppelverarbeitung. |
| UB2 | Die L2-Zuordnung fehlte. Sie steht jetzt als KI-Aussage neben der gesonderten Einsicht in GD0. Die Übung ist ohne vorherige Prüfung der Leitstelle verständlich. | Bei einem zusätzlichen Export sucht der Leser die konkrete Anforderung und prüft die Vollständigkeit des Auftrags, auch wenn die KI eine Kennung nennt. |

Die [Regressionstests](../../../apps/ui/test/point-help.test.ts) sichern die
Darstellung der Daten ab. Bei der Erprobung jeweils protokollieren, wo jemand
ohne Hilfe weiterkam, einen Hinweis brauchte oder trotz fehlenden Belegs ein
Urteil abgeben würde. Eine erfolgreiche Navigation allein belegt kein Verständnis.

## Arbeitspaket B im Produkt

Der [Kern](../../../packages/core/src/review-support.ts) prüft Form, Fassungen und
Verweise. Aus der Reihenfolge der Veröffentlichungen ergeben sich offene Fragen
und betroffene Ziele. Der [Dienst](../../../apps/service/src/review-store.ts)
liest alte Projekte ohne Umschreiben. Der erste bestätigte Erweiterungseintrag
veröffentlicht Schema 3 mit der letzten Erweiterungsrevision. Die Einträge
liegen projektgebunden in den bestehenden Verlaufsobjekten. Bei Lese- oder
Prüffehlern wird kein leerer Ersatzstand veröffentlicht.

| Zugang | Inhalt und Grenze |
| --- | --- |
| Übersicht | Anzahlen, betroffene Ziele, Status und betroffene Materialarten je Anbieter. Der Verlauf eines Prüfstands zeigt damalige offene Bezüge ohne Fragetext. |
| `POST /api/support/details` | Lokaler Abruf auf Wunsch mit Projekt, Revision und Prüfgrundlage. Vollständige veröffentlichte Einträge auch im ausdrücklich erstellten ZIP. |
| `POST /api/support/output` und Bericht | Betroffene Ziele und offene Folgen für Arbeitsstand und gewählten Abschluss getrennt. Nur heute freigegebener Wortlaut für die damalige Fragefassung. |
| `POST /api/report/check` | Vor Druck oder PDF den Inhalt samt Dateiauswahl, Durchgang und Freigabe mit dem vorbereiteten Bericht vergleichen. Laufender Fortschritt und Kontingent sind keine Berichtsgrundlage. |

## Arbeitspaket C im Produkt

Das [Interview](../../../apps/ui/src/app/interview.component.ts) bleibt bis
zur ausdrücklichen Übernahme im Fenster. Eine Vorschau gilt jeweils für eine
Änderung. `POST /api/support` erwartet einen fachlichen Auftrag mit Projekt,
Revision, Prüfgrundlage und Vorgangskennung. Der [Dienst](../../../apps/service/src/project-support.ts)
ermittelt Zielschlüssel und Vergleichswerte selbst. Bei entfallenen Zielen
erfordert eine neue Fragefassung eine ausdrückliche Zuordnung. Die Klärung
des alten Ziels wird dabei nie übernommen.

Der [Verlauf](../../../apps/service/src/project-history.ts) veröffentlicht Frage,
Urteilsfolgen und Revisionswechsel zusammen. Zur Laufzeit vergleicht der Dienst
die gewählte Grundlage mit dem geöffneten Stand. Frühere Prüfstände behalten
ihre damaligen offenen Bezüge. Eine erneute Bestätigung bindet den tatsächlichen
Wert im Rahmen oder in der Einstufung. Ein abgebrochener Wechsel lässt „Darf“
offen. Externe Auskünfte muss der Prüfer selbst aktualisieren.

[ProjectJobs](../../../apps/service/src/project-jobs.ts) prüft die Materialarten
je Aufruf nach dem Warten und erneut unter Projektsperre vor der Sprachbindung.
Bei LM Studio unterscheidet der Dienst lokale Endpunkte anhand eines Hashs
aus Protokoll, Host und Port. Bei den Kommandozeilenclients bleibt die
Kontozuordnung unbekannt. Frühere Aussagen mit unklaren Auszügen können alle
Materialarten enthalten. Browserdienst und Desktop müssen die Regeln kennen.

Die Materialart `environment` aus [Entscheidung 118](entscheidungen.md#118-umgebungsvorgaben-in-modellanfragen)
folgt den tatsächlich ausgewählten EN-Fragen. Der Dienst übernimmt den
Wortlaut aus dem Prüfplan, prüft ihn bei einer Sammelanfrage einmal auf
Geheimnisse und ordnet ihn jeder gewählten Gruppe zu. Bei Rückfragen und
Gegenprüfungen ist er Teil der überprüften Aussage. Der Dienst bindet die
Vorschau an die Anfrage. Ein späterer Wechsel des Maßstabs erfordert eine
neue Vorschau. Die Oberfläche zeigt den Wortlaut als Text, auch bei der
gesonderten Freigabe eines Geheimnisses.

Der Dienst setzt beim Anlegen und Aufheben einer Regel `materialVersion: 2`.
Beim Lesen erweitert der Kern ältere Regeln für `guidance` ohne diesen
Versionsnachweis um `environment`. Das betrifft nur den wirksamen Umfang.
Der Dienst nennt der Oberfläche die betroffenen aktiven Regelkennungen
in `extendedGuidance`. Der gespeicherte Verlauf bleibt unverändert.

## Arbeitspaket D im Produkt

[Entscheidung 111](entscheidungen.md#111-tragfähigkeit-abdeckung-und-verwendung-von-testergebnissen)
verbindet die [gemeinsamen Testbelege](#gemeinsame-testbelege) mit dem Urteil,
der Klärung und der Behebung. Der Dienst veröffentlicht den aktuellen Beleg
und den zugehörigen Journaleintrag gemeinsam. Die Zuordnung zum Projektstand
und die Gesamtdeckung bestätigt der Prüfer ausdrücklich.

## Stufe 5 im Produkt

[Entscheidung 112](entscheidungen.md#112-hilfen-für-den-ganzen-katalog-und-erprobung)
erweitert den Lesebereich auf 44 Themen und 24 Entscheidungen im Ablauf.

- **Prüfpunkte.** Die fünf ausführlichen [Werkstattaufgaben](pruefbeispiele.md)
  bleiben erhalten. Die [Kurzfälle](../../../apps/ui/src/app/i18n/de/guides.ts)
  ergänzen die übrigen 36 festen Punkte, GD0 und je eine Verfahrenshilfe zu GD
  und EN. Eingebaute SN-Punkte nutzen ebenfalls die Umgebungsregel. Nur ein
  konkreter Punkt aus dem offenen Plan kann Ziel des Rücksprungs sein. Zwei
  EN-Punkte teilen den Hilfetext, behalten aber getrennte Ansichten, Fragen
  und Urteile. Die Auflösung bleibt beim Themenwechsel geschlossen.
- **Ablauf.** Die [Schritthilfen](../../../apps/ui/src/app/i18n/de/steps.ts)
  erklären die 13 Einstufungsfragen, die drei weiteren Bedingungen und acht
  Entscheidungen zu Rahmen, Umfang, Versand, Befund, Urteil, Abschluss,
  Bericht und Folgeprüfung. Die Schaltflächen zum Bestätigen und die bereits
  angezeigten Belege bleiben am ursprünglichen Schritt. Eine Hilfe kann weder
  ein Urteil noch eine Antwort, einen Versand oder eine Sachfrage auslösen.
- **Lesen.** Das Handbuch gruppiert die Punkte und filtert Hilfen und
  Kapitelüberschriften. Es verwendet dieselben lokalen Inhalte wie die
  jeweilige Seite. Die KI-Aussagen unter „Anwenden“ werden nach Thema aus
  den vorhandenen Abschnitten des Lagebilds eingeblendet. Die Auswahl ist
  ein Einstieg und keine Vollständigkeitsprüfung. Für tatsächliche Geltung,
  Maßstab und Pflicht bleibt der Dienst maßgeblich.
- **Redaktion.** Kurzfälle enthalten Begriff und Zweck, Beispielpaar,
  eigenen Prüfweg, Gegenprobe, Fachfrage, Übertragung und getrennte Lösung.
  Die englischen Texte sind durch die deutschen Felder typisiert. Die
  [Tests](../../../apps/ui/test/handbook.test.ts) vergleichen den Bestand mit
  dem Katalog und verhindern doppelte oder fehlende Zuordnungen. Nur der
  Lesebereich hält den aktuellen Aufklappzustand. Es gibt weder Lernprofil
  noch Erfassung von Antworten.

Die [Erprobung](erprobung.md) enthält sechs Aufgabenpaare und ein leeres
Beobachtungsprotokoll. Die [interne Gegenprüfung](hilfen-pruefung.md) deckt alle 44 Themen ab.
Unabhängige fachliche Gegenlese und Beobachtungen stehen aus.

## Was der Prüfer sieht

Die Unterstützung beginnt an der Entscheidung, die gerade ansteht. Wer eine
Frage bereits versteht, kann direkt an seinem Projekt arbeiten. Niemand muss
die Beispiele abarbeiten. Ein Hilfethema ist auch ohne geöffnetes Projekt im
Handbuch zu finden.

| Ebene | Einstieg und Inhalt | Verlassen der Ebene |
| --- | --- | --- |
| **Verstehen** | Neben der Frage. Kurzer Begriff, Zweck und Folge der Antwort. Bei S5 etwa „Bleibt nach dem Schließen etwas gespeichert? Denke auch an Protokolle und Kopien.“ | Zuklappen oder eine Vertiefung wählen. Keine Änderung der Antwort. |
| **Lernen** | Aufklappbarer Lesebereich. Beispiel, Gegenbeispiel, Gegenprobe, Übung und getrennt aufrufbare Auflösung. Immer als erfundenes Material gekennzeichnet. | Am selben Punkt weiterlesen oder zur Projektuntersuchung wechseln. |
| **Anwenden** | Zu den vorhandenen Fakten, KI-Aussagen und Belegen am eigenen Stand. Untersuchte und fehlende Wege benennen. Eine Sachfrage anlegen oder ein Urteil vorbereiten. | Zur ursprünglichen Frage, Zeile und Eingabe zurückkehren. Erst eine bewusste Aktion speichert eine fachliche Änderung. |

### Beispielansicht bei S5

Die folgende Skizze zeigt den Zustand nach dem Öffnen von „Anwenden“. Die Angaben
zum Beispielprojekt sind erfunden. Die Schaltflächen bezeichnen vorgeschlagene
Aktionen.

```text
Einstufung   ›   S5   Hält die Anwendung Daten dauerhaft?
Bisher bestätigt   Nein                  Erneut zu prüfen

Verstehen       Lernen       [Anwenden]

Im eigenen Projekt
  Gelesen       versand.ts · Zeile 48 · Hinweis auf einen Schreibvorgang
  KI-Aussage    L8 nennt ein Versandbuch · Fundstelle ansehen
  Offen         Bleibt der Eintrag nach einem Neustart erhalten?

Folge der bisherigen Antwort
  DS1 und DS3 fehlen im Plan. Bei S4 „ja“ hängt auch DS2 von S5 ab.
  Vor „Darf“ ist S5 erneut zu bestätigen oder zu ändern.

[Stelle ansehen]   [Sachfrage bearbeiten]   [Zurück zur Einstufung]
```

Der Hinweis auf eine Schreibstelle belegt weder Dauer noch Zweck der Speicherung.
„Stelle ansehen“ öffnet den schreibgeschützten Betrachter. Die Seite zur
Einstufung behält ihre Eingabe. „Sachfrage bearbeiten“ zeigt vor dem Speichern
die betroffenen Entscheidungen und die Wirkung auf frühere Urteile. Die App
kreuzt weder „ja“ an noch erklärt sie DS3 vorzeitig für anwendbar.

### Wie die Hilfe in die vorhandenen Seiten passt

| Ort | Angebot | Was bestehen bleibt |
| --- | --- | --- |
| Erstes Projekt und Rahmen | Lokales Interview anbieten. Antworten, Vermutungen und ungeklärte Angaben nebeneinander prüfen. „Später“ führt zum normalen Rahmen. | Kein Zwang zum Interview, keine Vorwahl. Rahmen und Versandregeln gelten auch beim Überspringen. |
| Vorschau und mögliche Geheimnisse | Betroffene Empfänger, Materialarten und Grund einer Zurückhaltung erklären. Auf eine lokale Klärung verweisen. | Vollständige Vorschau und gesonderte Geheimnisfreigabe. |
| Sichtung, Lagebild, Umfang | Bei einer Lücke zeigen, welche Aussage sie einschränkt. An eine vorhandene Datei oder Vorgabe springen. | Warnungen zu veralteten Plänen, ausgelassene Teile und manuelle Auswahl. |
| Einstufung, GD0 und Zielkatalog | Vor dem Bestätigen zeigen, welche Punkte hinzukommen, entfallen oder Pflicht werden. | Nur die vorhandene Fachlogik berechnet die Auswirkung. Keine Annahme durch Lesen. |
| Prüfpunkt, Befund, Betrachter | Mit derselben Stelle zwischen Prüffrage, Beleg und Code wechseln. Eine menschliche Sachfrage und eine KI-Rückfrage getrennt anbieten. | Eigenständige Urteile zu Befund und Punkt. Keine neue Art von KI-Aufruf. |
| Stand, Abschluss, Prüfbogen | Offene Fragen nach Wirkung ordnen. Von der fehlenden Voraussetzung direkt zur betroffenen Festlegung springen. | Die bestehende Leiste „Nächster Schritt“ bleibt die gemeinsame Navigation. Auch bei einer Sperre bleiben Gründe für „Darf nicht“ dokumentierbar. |
| Frühere Prüfung | Historischen Stand und damalige Lücken kennzeichnen. Wechsel zur heutigen Prüfung ausdrücklich anbieten. | Keine Bearbeitung des eingefrorenen Ergebnisses. |

**Navigation im Entwurf.** Auf breiten Fenstern bleibt die Arbeitsfläche neben
dem Lesebereich sichtbar. Bei wenig Platz öffnet sich die Hilfe in einer eigenen
Ansicht mit demselben Rückweg. Öffnen und Schließen funktionieren per Tastatur.
Beschriftete Überschriften, Aufklappzustand und Text kennzeichnen die Herkunft.
Farbe oder Zeigerkontakt allein reichen nicht. Beim Schließen erhält das
auslösende Element den Fokus zurück.

Der Rückweg merkt sich je Fenster Projekt, aktuelle Prüfung oder Prüfstand,
Punkt oder Frage, Fundstelle mit Dateihash, aktive Ebene, Scrollposition und
Fokus. Eingaben bleiben beim ursprünglichen Formular. Nach einer Änderung
zeigt die App den alten Bezug und bietet den neuen Stand an. Sie springt
nicht still zur gleichen Zeilennummer einer anderen Fassung. Bei Projektwechsel
oder Schließen warnt sie vor dem Verwerfen freier Entwürfe. Abbrechen erhält
den Entwurf. Ein erzwungenes Prozessende kann ungespeicherte Eingaben verlieren.

### Wie „Anwenden“ zu den fünf Beispielen führt

Für den Übergang in ein echtes Projekt ordnet der Dienst die Themenkennung
dem wirksamen Punkt und dessen vorhandenen Daten zu. Die Werkstattdaten
bleiben im Lesebereich. Die [Quellen am Punkt](../../../packages/core/src/review.ts)
bestimmen, welche Anhaltspunkte angeboten werden können.

| Thema | Einstieg ins eigene Projekt | Grenze der Aussage |
| --- | --- | --- |
| MI3 | Beteiligte Komponenten und Beziehungen aus L5 und L7, gelesene Importhinweise und Aufrufer im Betrachter | Die Breite einer Schnittstelle folgt nicht aus der Anzahl der Importe. |
| SE2 | Gelesene Eingänge, Netz- und Schreibstellen, Außenwirkungen aus L8 | Der Prüfer muss den Vertrauenswechsel und die tatsächliche Entscheidung belegen. |
| DS3 | Bei S5 „ja“ von den Schreibstellen zu den Ablagen und zugeordneten Testbelegen | Ein Löschlauf für die Hauptablage sagt nichts über weitere Kopien. |
| RE1 | Bei S3 „ja“ von der Verbindung und L8 zum Fehlerweg und Testbericht | Ein dokumentierter Ausfall klärt nicht automatisch die ausdrückliche Ablehnung. |
| UB2 | Von beobachteten Fähigkeiten und Hinweisen aus L2 und L8 zurück zu GD0 und den angenommenen Anforderungen | Fehlende oder gekürzte Vorgaben können den Abgleich begrenzen. |

Wenn der Punkt noch fehlt, erklärt die Hilfe die Voraussetzung und bietet
den Weg zur Einstufung an. Fehlt das Lagebild, bleiben die lokal lesbaren
Stellen verfügbar. Ist eine KI-Aussage veraltet, steht ihr Stand dabei.
Eine Rückfrage gibt es nur an einem dafür zulässigen Kommentar oder Befund.
Weder der Wechsel zum Projekt noch eine leere Trefferliste startet einen Aufruf.

## Zuständigkeiten

Zwei getrennte Wege treffen sich erst bei der Anzeige. Die Hilfe liefert eine
Erklärung und mögliche Untersuchungsschritte. Die Wirkung einer Antwort kommt
aus derselben Auswertung wie der Prüfbogen.

```text
Redaktion DE/EN  →  lokale Themen  →  Verstehen und Lernen
                                            ↓ Themenkennung
Projektdateien   →  Dienst         →  fachliche Auswertung  →  Anwenden
                          ↑                  ↓
                     Projektjournal  ←  bestätigte Änderung
                                            ↓
                             Stand, Abschluss, Prüfbogen und PDF
```

| Verantwortung | Vorhandener Anschluss | Vorgeschlagene Erweiterung |
| --- | --- | --- |
| Redaktion und Lesebereich | [Handbuchinhalt](../../../apps/ui/src/app/handbook-content.ts), [Textdarstellung](../../../apps/ui/src/app/handbook.component.ts) | Ein lokales Themenverzeichnis für Handbuch und Hilfe, kleine typisierte Textbausteine und getrennte Beispieldaten. |
| Interaktion | [Navigation](../../../apps/ui/src/app/next.ts), [Punktansicht](../../../apps/ui/src/app/review.component.ts) | Gemeinsamer Hilfebereich mit eigenem Navigationszustand. Reine Funktionen für Rückweg, Gruppierung und Entwurfsschutz. |
| Fachregeln | [Einstufung](../../../packages/core/src/classification.ts), [Prüfung](../../../packages/core/src/review.ts), [Verlauf](../../../packages/core/src/review-history.ts) | Getrennte Kernmodule für Sachfragen, Belegprüfung und Weitergaberegeln. Sie liefern begründete Ergebnisse an die vorhandene Auswertung. Kein Dateizugriff. |
| Gemeinsame Datentypen | [Prüfvertrag](../../../packages/core/src/review-contract.ts), [Aufrufe](../../../packages/core/src/call-contract.ts), [UI](../../../apps/ui/src/app/api.ts) | Typen für Zusammenfassung, Detailansicht, Änderungen und Ausgabe. Die UI übernimmt nur Typen aus dem Kern. Der Dienst validiert jede Eingabe zur Laufzeit. |
| Projektdienst | [Projekt](../../../apps/service/src/project.ts), [Prüfkontext](../../../apps/service/src/project-review-context.ts), [Verlauf](../../../apps/service/src/project-history.ts) | Ein eigener Dienst für übernommene Angaben und Klärungen verbindet Projektkontext und Journal. In `project.ts` bleiben Zusammenschaltung und Weiterleitung. |
| Beide Hosts | [Anwendung](../../../apps/service/src/application.ts) | Dieselben Lese- und Schreibwege für Browser und Desktop. Kein zweiter Entscheidungsweg im Electron-Fenster. |

### Wissen pflegen

Das vorhandene Handbuch wird beim Bau eingebunden. Für die Hilfen empfiehlt
sich je Thema ein redaktioneller Eintrag mit stabiler Kennung, Ziel im Ablauf,
kurzer Erklärung, Beispielpaar, Untersuchungsschritten, Gegenprobe, Fachfrage,
Übung und Auflösung. Die fünf [Werkstattbeispiele](pruefbeispiele.md) sind die
redaktionelle Vorlage. Handbuch und Prüffrage beziehen sie aus derselben Quelle.

- Deutsch definiert die benötigten Felder. Beide Sprachen benötigen dieselben
  Identitäten, Abschnitte und gültigen internen Verweise. Bei fehlender
  Übersetzung meldet die redaktionelle Prüfung einen Fehler. Keine stillen
  Ersatztexte in der anderen Sprache.
- Der Themeninhalt enthält keine ausführbaren Regeln. Geltung, Pflicht,
  Erfüllungskriterium und Belegart stammen aus dem aktuellen Katalog.
  Die Beispiele zeigen ihren eigenen fiktiven Rahmen. Ein verschärfter
  Zielkatalog im offenen Projekt bleibt davon unabhängig.
- Für dynamische GD- und EN-Punkte erklärt eine passende allgemeine Hilfe
  das Prüfverfahren. Projektspezifische Anforderungen bleiben als fremder
  Text gekennzeichnet. Sie können weder redaktionelle Inhalte ersetzen
  noch Aktionen oder Links auslösen.
- Lesetexte und Beispiele sind lokal verfügbar. Die Sprachwahl folgt der
  App. Eigene Angaben bleiben im Original. Eine neue Textfassung berührt
  keine Projektbewertung. Es gibt keine Lernstatistik und keine automatische
  Weitergabe von Fragen an ein Modell.

## Fachliche Daten und ihre Lebensdauer

Die folgende Aufteilung beschreibt Begriffe und Beziehungen. Dateinamen oder
konkrete Schnittstellen neuer Module sind damit noch nicht festgelegt.

| Gegenstand | Identität und Inhalt | Wann ändert sich die Wirkung? |
| --- | --- | --- |
| Freier Entwurf | Fenster, Projekt, Ausgangsfrage und ungespeicherte Eingabe | Verlassen mit Warnung. Keine Wirkung auf die Prüfung, keine Aufnahme in Sicherungen. |
| Übernommene Projektangabe | Eigene ID, Aussage, Herkunft, bekannt oder vermutet, Bezug auf Einsatz oder Anforderung, Fassung | Korrektur erhält den früheren Stand. Erst eine bestätigte fachliche Festlegung ändert Rahmen oder Einstufung. |
| Sachfrage | Beständige ID, Anlass, Wortlaut, zuständige Fachkenntnis, erwarteter Nachweis, Verlauf | Eine Auskunft kann mehrere Punkte berühren. Ihr Eingang allein erledigt keinen davon. |
| Bezug einer Sachfrage | Frage und konkrete Einstufungszeile, Rahmenentscheidung oder Prüfpunkt, je Bezug Bedeutung, Grundlage, Status und Begründung | Entscheidung und Klärung gelten für diesen Bezug. Eine Teilantwort kann weitere Bezüge offen lassen. |
| Testbericht | Eigene ID und Version, gemeinsame Quelle und geprüfter Stand | Eine Änderung an Quelle oder Stand betrifft die damit belegten Punkte. Keine automatische Gleichsetzung zweier gleichnamiger Berichte. |
| Ergebnis am Punkt | Berichtsbezug, Punktidentität, geprüfter Bereich, Ergebnis, Grenzen und ausdrückliche Bewertung der Tragfähigkeit | Änderungen am Einzelergebnis betreffen nur seinen Punkt. Ein Bericht allein setzt kein Urteil. |
| Weitergaberegel | Projekt, Zielbereich, Materialarten, ausdrücklich ungeklärt oder verneint, Version und begründete Aufhebung | Vor jeder betroffenen Übergabe aktuellen Geltungsbereich prüfen. Fehlender Eintrag bescheinigt keine Erlaubnis. |
| Freigabe eines Kurztexts | Sachfrage und deren Fassung, exakter Kurztext, Freigabe oder Widerruf, Revision | Steuert allein, was in neu erzeugtem Prüfbogen und PDF erscheinen darf. |

**Übernahme aus dem Interview.** Die Vorschau zeigt pro Angabe das ausgewählte
Ziel und den zu speichernden Wortlaut. „Als Angabe übernehmen“, „Sachfrage
anlegen“ und „Weitergabe zurückhalten“ sind verschiedene fachliche Handlungen.
Vor dem Speichern ist sichtbar, dass die übernommenen Inhalte im ausdrücklich
erstellten ZIP enthalten sind. Eine ausdrücklich erklärte Versandbeschränkung
muss als solche erfasst und bestätigt werden. Ein nicht gespeicherter Satz in
einem Entwurf wird weder semantisch ausgewertet noch als Freigabe verstanden.
Bei fehlgeschlagener Speicherung bleibt die Eingabe erhalten und die App meldet,
dass die Beschränkung nicht projektweit gespeichert ist.

### Sachfragen und Gültigkeit

Eine Frage kann schon vor dem Lagebild entstehen. Der Dienst muss daher auch
dann eine Projektangabe, eine Sachfrage oder eine Weitergaberegel schreiben
können, wenn noch keine Punktliste vorliegt. Eine Zuordnung über Namen oder
die jeweils sichtbare Zeilennummer ist ausgeschlossen.

| Schritt am einzelnen Bezug | Was der Prüfer festhält | Folge |
| --- | --- | --- |
| Anlegen | Ziel und Bedeutung, informierend oder entscheidend | Die offene entscheidende Frage wird beim Ziel sichtbar. |
| Teilantwort | Auskunft, Quelle und verbleibende Unklarheit | Alle ungeklärten Teile bleiben offen. Kein automatischer Wechsel zu „informierend“. |
| Klären | Begründung und gegebenenfalls Nachweis, Geltungsbereich | Dieser Bezug ist geklärt. Ein zuvor überholtes Urteil bleibt überholt. |
| Herabstufen | Warum die Frage für dieses Ziel nicht entscheidend ist, gegebenenfalls Nachweis | Die Frage bleibt nachvollziehbar. Andere Bezüge behalten ihre Wirkung. |
| Erneut prüfen | Die damalige Grundlage hat sich geändert oder lässt sich nicht vergleichen. | „Erneut zu prüfen“ beziehungsweise „ungeprüft“ zählt bei einem entscheidenden Bezug wie eine offene Klärung. |

Als Vergleichsgrundlage je Klärung kommen die tatsächliche Fragefassung, der
betroffene Maßstab, verwendete Projektangaben, ausgewählte Dateien mit Hash,
relevante Leselücken und die benutzten Belegversionen infrage. Bei Aussagen über
Vollständigkeit zählt auch die Menge der relevanten Dateien einschließlich
Zugängen und Abgängen. Ein Git-Stand allein reicht dafür nicht. Eine Änderung
an der Hilfesprache, ein Besuch oder eine unbeteiligte Notiz sind keine Gründe
für eine erneute Klärung.

Bei GD-Punkten werden die angenommene Anforderung und ihre Quelle berücksichtigt.
Bei EN-Punkten zählen der konkrete Katalogeintrag und die wirksame Umgebung.
Entfällt ein Ziel, bleibt sein früherer Bezug im Verlauf. Bei einem Ersatz ohne
gesicherte Identität bietet die App eine manuelle Zuordnung an. Solange die
Übertragbarkeit ungeklärt ist, gibt es keinen übernommenen Entlastungsnachweis.
Eine externe Auskunft ohne maschinell prüfbare Quelle bleibt eine datierte
Angabe des Prüfers. Änderungen außerhalb des gelesenen Bereichs erkennt die App
nicht von selbst.

### Was vor einem Urteil zählt

Der Kern berechnet getrennt die Gründe am einzelnen Punkt, die bestehende
Pflichtregel und die Voraussetzungen für die Abschlussentscheidung. Die UI
zeigt diese Gründe auch dann, wenn mehrere zugleich gelten. Der Dienst prüft
sie beim Speichern erneut.

| Konstellation | Punkt und Plan | Abschluss |
| --- | --- | --- |
| Entscheidend offene Frage zu einem Pflichtpunkt | Kein „erfüllt“, auch nicht gesammelt. Ein altes „erfüllt“ zählt nicht mehr. | Ohne gültiges, nach bisherigen Regeln zählendes Urteil bleibt die Pflichtregel offen. |
| Dasselbe an einem informierenden Punkt | Gleiche Wirkung am Punkt, keine neue Pflicht. | Keine allgemeine Sperre durch diese Frage. Eine Entscheidung, deren Grundlage überholt ist, braucht eine neue Beurteilung. |
| Mehrere entscheidende Fragen | Alle betroffenen Bezüge prüfen. Schließen nur einer Frage reicht nicht. | „Darf nicht“ und „Noch nicht entschieden“ bleiben nach den bestehenden Regeln möglich. |
| Gültiges „nicht anwendbar“ oder angenommenes Restrisiko | Begründung und bisherige Regeln gelten. Die Frage bleibt sichtbar. | Die Ausnahme darf die erneute Bestätigung einer angezweifelten Einstufung nicht umgehen. |
| Frage zu einer bestätigten Einstufungszeile | Plan mit Warnung und den möglichen Folgen zeigen. Unabhängige Urteile bleiben bearbeitbar. | Auch bei formal erfüllter Pflichtregel kein neues „Darf“ vor Bestätigung oder Änderung der betroffenen Festlegung. |

**Durchgang mit S5.** S5 war „nein“. DS3 fehlt deshalb. Der Prüfer stuft die
ungeklärte Dauer der Speicherung als entscheidend für S5 ein. Eine bloße Suche
bei vorhandenen Pflichtpunkten würde diesen Fall übersehen. Der Abschluss
prüft die betroffene Zeile unabhängig vom Punktplan. Ein früheres „Darf“ bleibt
mit seinem damaligen Stand erhalten. Die aktuelle Ansicht zeigt die offene
Grundlage. Klärung und erneute Bestätigung sind unterscheidbar. Bei unveränderter
Antwort bestätigt der Prüfer S5 mit dem aktuellen Nachweis erneut. Ändert er die
Antwort, greift der vorhandene Weg zur Neueinstufung. Der Kern erstellt den
Plan mit DS1 und DS3 sowie bei S4 „ja“ auch DS2 neu. Ein neu geltender Punkt
startet ohne aus der Frage abgeleitetes Urteil.

### Gemeinsame Testbelege

Für die elf T-Punkte aus [Entscheidung 107](entscheidungen.md#107-testbelege-weitergabe-und-sachfragen)
braucht „erfüllt“ einen passenden, aktuellen Nachweis. Die Oberfläche zeigt die
gemeinsame Quelle und den geprüften Stand einmal. Neben jedem zugeordneten Punkt
stehen sein Bereich, das konkrete Ergebnis und die Beurteilung durch den Prüfer.
Ein Textfeld allein kann die fachliche Tragfähigkeit nicht beweisen. ainalyxr
führt keine Tests des Projekts aus.

| Ein Bericht „Werkstatt, Build 81“ | Ergebnis und Grenze | Wirkung |
| --- | --- | --- |
| DS3 · L-17 | Entfernung aus dem Versandbuch und seiner Suchkopie dokumentiert. Weitere Ablagen gesondert klären. | Der Prüfer kann die Tragfähigkeit für diese beiden Ablagen bestätigen. „Erfüllt“ erfordert ausreichende Abdeckung des ganzen relevanten Bereichs. |
| RE1 · V-10 bis V-12 | Der weitere Weg nach einer Ablehnung wurde nicht untersucht. | Trotz gemeinsamer Quelle bleibt die entscheidende Lücke bei RE1 offen. |
| Korrektur nur von V-12 | Der Prüfer erhält ein ergänztes Ergebnis. | RE1 erneut beurteilen. DS3 bleibt unberührt, sofern dessen Grundlage gleich ist. |
| Berichtigung der gemeinsamen Buildnummer | Die Quelle bezog sich auf einen anderen Stand. | Beide Zuordnungen erneut prüfen. Eine Änderung an einem verwendeten externen Beleg wirkt nach Entscheidung 92 auch auf den Abschluss. |

Ein fachlich relevantes Scheitern oder eine entscheidende Lücke kann nicht
durch Ankreuzen der Tragfähigkeit aufgehoben werden. Die App kann ausdrücklich
erfasste Widersprüche prüfen. Der Mensch beurteilt die Aussagekraft des
Berichts. Die eigene Prüffrage bleibt maßgeblich. Bei TE3 umfasst sie auch
den Erfolg aller Tests für den geprüften Stand. Ein für DS3 unbedeutender
Fehlschlag kann für TE3 entscheidend sein.

## Schreiben, Lesen und Migrieren

### Ein gemeinsamer Schreibweg für beide Hosts

Heute veröffentlicht [review-store.ts](../../../apps/service/src/review-store.ts)
über `review.json` den Arbeitsstand und die Verweise auf unveränderliche
Journalobjekte. Die [Einstufung](../../../apps/service/src/project-classification.ts)
liegt in `classification.json`. Beide verwenden die Projektsperre. Zwei
getrennte Dateiersetzungen bilden damit noch keine gemeinsame Transaktion.

**Vorschlag.** Übernommene Angaben, Fragengeschichte, Belegzuordnungen,
Versandbeschränkungen und Textfreigaben ins Projektjournal aufnehmen. Die
getrennten Fachmodule berechnen die Änderungen. Der Dienst veröffentlicht
zusammengehörige Folgen in derselben Revision. Keine zweite Liste offener
Punkte in der Oberfläche oder in einer unabhängigen Hilfedatei führen.

1. Der Client übergibt Projekt, gelesene Revision, wirksame Prüfgrundlage,
   Vorgangskennung, Ziel und beabsichtigte Änderung. Eine Vorschau hat keine
   Schreibwirkung. Namen, Anzeigetexte und vom Client berechnete Freigaben
   sind keine Entscheidungsgrundlage.
2. Unter der Projektsperre prüft der Dienst den aktuellen Stand. Bei einer
   echten Wiederholung desselben Vorgangs gilt das gespeicherte Ergebnis.
   Abweichender Inhalt mit derselben Kennung oder ein veralteter Stand führt
   zum Konflikt. Der Entwurf bleibt sichtbar. Keine automatische Wiederholung
   einer Entscheidung.
3. Der Kern prüft die fachlichen Voraussetzungen. Frage und Folgen für
   betroffene Urteile, heutige Entscheidung und offene Gründe bilden eine
   Änderung. Änderungen an Lesetexten oder am UI-Zustand erzeugen keinen
   Journaleintrag.
4. Der Dienst prüft die neuen Objekte vor der Veröffentlichung. Bei Fehler
   bleibt der letzte veröffentlichte Stand maßgeblich. Eine neue Übersicht
   wird aus einer konsistenten Revision berechnet. Umfangreiche Texte und
   vollständige Verläufe werden erst in der Detailansicht geladen.

**Sonderfall Einstufung.** Zuerst wird der Klärungsbedarf im Journal vermerkt.
Die spätere Bestätigung oder Änderung durchläuft die vorhandene Einstufung.
Erst nach Prüfung der tatsächlich gespeicherten Zeile und des zugehörigen
Fragenstands darf das Journal die erneute Bestätigung vermerken. Fehlt der
zweite Schritt nach einem Abbruch, bleibt „Darf“ gesperrt. Selbst ein identischer
Antwortwert beseitigt die Sperre nicht ohne erneute Bestätigung. Das gemeinsame
Verfahren darf die Projektsperre nicht innerhalb derselben Sperre erneut anfordern.

**Zwei verschiedene Vergleiche.** Die Journalrevision verhindert, dass ein
Formular eine fremde Änderung überschreibt. Für die spätere Gültigkeit eines
Urteils zählt nur seine fachliche Grundlage. Eine neue Frage bei DS3 darf einen
konkurrierenden Schreibversuch zu RE1 zur Aktualisierung zwingen. Sie entwertet
dadurch kein bestehendes RE1-Urteil. Die globale Revisionsnummer gehört weder
als einziges Gültigkeitsmerkmal in einen Beleg noch pauschal in alle
Bestätigungen von Modellanfragen.

### Lesewege und Verträge

| Weg | Vorgeschlagene Daten | Grenze |
| --- | --- | --- |
| Projektübersicht und „Nächster Schritt“ | Anzahlen nach Wirkung, offene Ziele, Grundkennungen, Stand der Auswertung | Eine Frage mit drei Bezügen zählt einmal als Frage. Betroffene Ziele werden getrennt gezählt. |
| Lokale Detailansicht | Frage, Bezüge, Verlauf, Projektangaben, heutige Belege und Entwurf der Kurzfassung | Ausdrücklicher Abruf für das offene Projekt und die passende Revision. Keine Übernahme als allgemeiner Modellkontext. |
| Bestätigte Änderung | Getrennte Aufträge für Übernahme, Klärung, Neubewertung, Testbeleg, Weitergaberegel und Textfreigabe | Die vorhandenen Befund-, Punkt- und Abschlussurteile bleiben eigene Vorgänge. |
| Prüfstand, Folgeprüfung und Vergleich | Zeitpunkt, Regelversion, Zielkennungen, damalige Wirkung, Nachweisversionen und Lücken | Historische Bewertung aus dem damaligen Zustand. Keine nachträgliche Ergänzung alter Stände mit heutigen Angaben. |
| Prüfbogen und Bericht | Für die Ausgabe zugelassene Sicht mit aktueller Freigabefassung | Kein vollständiges Klärungsprotokoll in einem versteckten Feld oder im Druckdokument. |

### Ältere Projekte und Fehlerfälle

- Der heutige Leser akzeptiert ältere Daten, Schema 2 und Schema 3. Erst eine bestätigte Änderung schreibt
  das neue Format. Frühere Journalobjekte bleiben unverändert. Ein bereits
  vorhandener Verlauf darf bei der ersten Übernahme nicht verloren gehen.
- Bei alten T-Urteilen lässt sich aus einem Freitext keine ausdrückliche
  Tragfähigkeitsbewertung je Bereich ableiten. Fehlt der Nachweis, erscheint
  das frühere „erfüllt“ in der heutigen Prüfung als ungeprüft und zählt vor
  Neubewertung nicht. Den alten Text anzeigen und eine bewusste Übernahme
  anbieten. Frühere Ausnahmen nach ihren eigenen Regeln behandeln. Ein
  historischer Abschluss bleibt als damaliges Ergebnis sichtbar.
- Fehlen einer alten Fassung Sachfragen oder Versandregeln, ist kein Eintrag
  belegt. Beschädigte oder unvollständige neue Daten dürfen dagegen nicht als
  leere Liste gelten. Unsichere Urteile, Abschluss und betroffene Übergaben
  zurückhalten. Den Lesefehler zeigen und lokales Lesen ermöglichen, soweit
  dessen Grundlage intakt ist.
- Bei der Umstellung Browserdienst und Desktop gemeinsam aktualisieren.
  Ein älterer Dienst kennt die neuen Versandregeln nicht. Eine unbekannte
  Journalfassung allein schützt seine bisherigen Versandwege nicht zuverlässig.
  Als Abnahmebedingung für die Einführung den Betrieb beider Hosts auf einer
  unterstützten Fassung prüfen.

## Versand und Berichte

### Modellanfragen

[ProjectDispatch](../../../apps/service/src/project-dispatch.ts) vergleicht
heute Anbieter, Modell, Aufwand und Grenzen. Diese Angaben weisen keinen
konkreten Zugang oder Vertrag nach. Der Dienst braucht zusätzlich eine lokal
erkennbare Zuordnung zum verwendeten Zugang, soweit verfügbar. Keine
Zugangsdaten, Anmeldekennungen oder Geheimnisse in den Vergleichswerten oder
im Journal speichern. Bei fehlender eindeutiger Zuordnung eine möglicherweise
zutreffende Beschränkung vor dem Senden klären.

Als Materialarten bieten sich Struktur und Pfade, Vorgabe- und Buildtexte,
Quelltext, Dokumentation sowie mitgesendete frühere Aussagen und Auszüge an.
Maßgeblich ist der tatsächliche Inhalt jeder Teilanfrage. Ein Quelltextzitat
in einer früheren Antwort bleibt Quelltext. Unklare Herkunft darf eine
möglicherweise passende Beschränkung nicht umgehen.

| Eingetragene Beschränkung | Konkreter Aufruf | Erwartete Wirkung |
| --- | --- | --- |
| Alle Empfänger, Quelltext ungeklärt | Sichtung nur mit Struktur, Vorgabe- und Buildtexten ohne Quelltextauszüge | Keine Sperre aus dieser Regel. Die normale Vorschau bleibt. |
| Alle Empfänger, Vorgabe ungeklärt | Dieselbe Sichtung mit einer mitgesendeten Vorgabe | Zurückhalten, obwohl keine Quelldatei mitgeht. |
| Anbieter und Zugang A, alle Inhalte verneint | Anfrage über eindeutig anderen Zugang B | Diese Regel greift nicht. Weitere Regeln und Bestätigung prüfen. |
| Zugang A verneint, Zuordnung des verwendeten Clients unklar | Empfänger lässt sich nicht von A unterscheiden | Vor Versand klären. Ein anderer Modellname genügt nicht. |
| Weitergabe für eine Gruppe während der Wartezeit zurückgenommen | Mehrere Gruppen und abhängige Zusammenfassung | Betroffene und abhängige Aufrufe anhalten. Unabhängige Anfragen können weiterlaufen. |

Vor der Vorschau die Wirkung erklären. Nach dem Warten und unmittelbar vor der
Übergabe unter der Projektsperre erneut prüfen. In [ProjectJobs](../../../apps/service/src/project-jobs.ts)
muss die letzte Prüfung vor der ersten Sprachbindung liegen. Das gilt auch
nach Modellladen, bei Rückfragen, Wiederaufnahme und Gegenprüfung. Jede passende
Beschränkung wirkt. Bei einem Konflikt bleibt der Versand zurückgehalten.
Keine automatische Wiederaufnahme nach Klärung, keine stillen Kürzungen oder
Empfängerwechsel. Beim Stopp vor Übergabe kein gezählter Aufruf. Bereits
übergebenes Material lässt sich nicht zurückholen.

### Prüfbogen, PDF und ZIP

Die Auswertung braucht zwei Zeitpunkte. Für Punkt, Frage und Folgen gilt
die ausgewählte Prüfungsrevision. Für die Anzeige des Kurztexts gilt die
aktuelle Freigabe für genau diese Fragefassung und den Wortlaut. Ersetzt
eine inhaltlich neue Frage die alte, darf ihr Text nicht im früheren Ergebnis
auftauchen. Die bisherige Freigabe bleibt bis zum ausdrücklichen Widerruf
auf die frühere Fassung beschränkt. Für die neue Fassung ist eine eigene
Freigabe nötig. Eine Freigabeänderung ändert keine fachlichen Urteile.

1. Der Dienst baut die Ausgabesicht aus der damals gewählten Prüfung und
   den aktuellen Freigaben. Der volle Text einer Sachfrage und freie
   Interviewangaben gelangen nicht in diese Sicht. Ein Widerruf entfernt
   dort den Kurztext. Die historischen Folgen bleiben erkennbar.
2. Die Auswahl von Durchgang und Dateikommentaren sowie die Freigabefassung
   gehören zur Ausgabekontrolle. Kurz vor dem Druckdialog beziehungsweise der
   PDF-Erzeugung den aktuellen Stand beim Dienst erneut prüfen. Bei Änderung
   die Ausgabe mit Hinweis abbrechen. Die neu gelesene Ansicht erhält keinen
   Druckauftrag. Nach Prüfung des aktuellen Stands die Ausgabe ausdrücklich
   neu starten (109).
3. Die Übergabe an den Druckweg ist die Grenze der Kontrolle. Eine erzeugte
   Datei oder ein schon übergebener Druckauftrag kann durch einen Widerruf
   nicht zurückgerufen werden. Auch ein freigegebener Kurztext prüft keine
   anderen Berichtsinhalte auf sensible Angaben.
4. Das ausdrücklich erzeugte [Projekt-ZIP](../../../apps/service/src/store.ts)
   enthält den vollständigen veröffentlichten Klärungsverlauf und übernommene
   Angaben. Vorher auf diesen Unterschied hinweisen. Freie Entwürfe und
   unveröffentlichte Objekte bleiben draußen.

Die heutige [Historie](../../../packages/core/src/review-history.ts) hält für
externe Belege Versionen statt früherer Belegtexte fest. Diesen Schutz
beibehalten. In die unveränderlichen Prüfstände gehören zur Belegprüfung
Kennungen, Versionen, damalige Bewertung und Lücken. Die Belegtexte liegen
im Arbeitsstand. Im Klärungsverlauf auf den Beleg verweisen, ohne seinen
Inhalt in den Frageverlauf zu kopieren.

## Abnahmefälle

Die [Tests](tests.md) decken die umgesetzten Teile von A bis D ab.
Die vollständige Erprobung mit Anwendern steht aus. Die betroffenen Regeln sind im Kern, am Dienst und für
sichtbare Abläufe in Deutsch und Englisch zu prüfen. Für Modellwege ausschließlich
die vorhandenen Ersatzprogramme verwenden.

| Fall | Ausgangslage und Handlung | Erwartetes Ergebnis |
| --- | --- | --- |
| 01 | Erstes Projekt, Einstieg überspringen, später ein einzelnes Thema öffnen | Gleicher Maßstab und dieselben Urteile. Kein Erfahrungsprofil, kein Aufruf. |
| 02 | Ohne Projekt im Handbuch nach DS3 suchen, Beispiel auflösen | Beide Sprachen führen zum passenden Thema. Die Beispielfrist wird nie zur Projektvorgabe. |
| 03 | S5 bearbeiten, per Tastatur zur Stelle, im anderen Fenster Datei ändern, zurück | Eingabe und Fokus bleiben erreichbar. Geänderter Bezug erfordert Prüfung statt Sprung auf die falsche Zeile. |
| 04 | Interview vor Einstufung öffnen, nur eine von zwei Angaben übernehmen, schließen und exportieren | Warnung vor Verlust der zweiten Angabe. Nur die erste erscheint im ZIP. Keine Vorwahl oder Sprachbindung. |
| 05 | Eine Frage hängt entscheidend an DS3 und informierend an MI3. Nur eine Teilantwort trifft ein. | Eine Frage, zwei Bezüge. DS3 bleibt offen, MI3 unabhängig. Der Kurztext fehlt ohne Freigabe. |
| 06 | Entscheidend offene Frage bei einem sonst gesammelt bestätigbaren MI2 | Kein „erfüllt“ über Einzelurteil, Sammelaktion oder direkten Dienstaufruf. |
| 07 | Nach „Darf“ eine entscheidende Frage öffnen, dann begründet herabstufen | Frühere Bewertung bleibt im Prüfstand. Altes „erfüllt“ lebt nicht auf. Neues Urteil und eine neue darauf gestützte Entscheidung nötig. |
| 08 | S5 angezweifelt, DS3 fehlt. Speichern zwischen Einstufung und Bestätigungsnachweis abbrechen. | Lesbarer Plan mit Warnung. „Darf“ bleibt bis zur erneuten Bestätigung gesperrt. Nach bestätigter Änderung erscheint der korrekte Plan. |
| 09 | Den Text eines Beispiels ändern, dann eine für die Klärung verwendete Datei ändern | Nur die zweite Änderung löst die erneute Prüfung der abhängigen Klärung aus. Fehlende Vergleichsdaten ergeben „ungeprüft“. |
| 10 | Eine neue GD-Anforderung trägt denselben Titel wie eine ersetzte | Kein übernommener Beleg und keine automatisch zugeordnete Klärung. |
| 11 | Jede der elf T-Kennungen mit fehlender Quelle, altem Stand, offenem Widerspruch oder fehlender Tragfähigkeitsbewertung prüfen | Jede einzelne Lücke verhindert „erfüllt“. Ein tatsächlich tragfähiger Beleg erlaubt das eigene Urteil, setzt es nie selbst. |
| 12 | DS3 und RE1 teilen einen Bericht. Zuerst ein Einzelergebnis, dann die gemeinsame Quelle ändern. | Zunächst nur der betroffene Punkt, danach beide erneut prüfen. Abschluss nach 92 behandeln. |
| 13 | Gleichzeitige Klärung aus Desktop und Browser, danach identische Wiederholung des ersten Auftrags | Veraltete Änderung abgelehnt, Entwurf erhalten. Exakte Wiederholung erzeugt keine zweite Revision. |
| 14 | Vor Übergabe an einen vorbereiteten Client Weitergabe einschränken, andere Gruppe unverändert | Betroffene Übergabe unterbleibt, keine erste Sprachbindung dafür. Unabhängige Gruppe bleibt möglich. Geheimnisfreigabe umgeht die Sperre nicht. |
| 15 | Unklarer Zugang oder Quelltext in einer mitgesendeten früheren Aussage | Mögliche Überschneidung vor dem Versand klären. Lokaler Betrachter bleibt zugänglich. |
| 16 | Kurztext bei geöffneter Ausgabe widerrufen, früheren Durchgang neu drucken | Bei erneuter Prüfung vor Übergabe kein widerrufener Text. Damalige Auswirkungen sichtbar. Frühere Dateien unverändert. |
| 17 | Ältere Prüfstände und T-Urteile ohne Nachweis öffnen. Anschließend eine beschädigte Journalreferenz einlesen. | Historische Bewertung bleibt erhalten, heutiges Urteil ungeprüft. Schaden wird gesondert gemeldet und nicht als leere Historie fortgeschrieben. |
| 18 | Ausdrücklich exportiertes ZIP, Druckansicht, Modellvorschau und lokale Detailansicht vergleichen | Vollständiger Klärungsverlauf nur lokal und im ZIP. Keine Entwürfe im Export, keine unbeabsichtigten Frage- oder Belegtexte im Prompt. |

## Reihenfolge der Umsetzung

1. **Lesen und zurückfinden (umgesetzt).** Die fünf vorhandenen Beispielthemen mit
   „Verstehen“, „Lernen“ und lokalem „Anwenden“ einschließlich Handbuch,
   Tastatur und Entwurfsschutz verbinden. Noch keine neuen fachlichen
   Schreibvorgänge. Damit lässt sich die Bedienung früh beurteilen.
2. **Journal und Ausgabegrenzen (umgesetzt).** Verträge, Versionswechsel, Konfliktfälle,
   Trennung von interner und ausgabefähiger Sicht sowie ZIP prüfen. Erst
   danach dauerhafte Übernahmen anbieten.
3. **Interview, Sachfragen und Weitergabe (umgesetzt).** Die Entscheidungen zu
   Einstufung, Versand und Abschluss jeweils zusammen mit den zugehörigen
   Sperren im Dienst und dem Rückweg zur Klärung einführen. Keine Schaltfläche
   für einen Schutz anbieten, den ein anderer Host umgehen kann.
4. **Testbelege und Folgeprüfung (umgesetzt).** Gemeinsame Quellen, einzelne Ergebnisse,
   frühere Urteile und die Auswirkungen auf alle Ansichten gemeinsam prüfen.
   Vor der Freigabe alle Abnahmefälle einschließlich großer Verläufe wiederholen.

Der Stand von Redaktion und Erprobung steht unter [Stufe 5](#stufe-5-im-produkt).
Der Architekturentwurf liefert dafür Kriterien. Er belegt noch nicht, dass die
Hilfen im praktischen Einsatz verständlich sind.

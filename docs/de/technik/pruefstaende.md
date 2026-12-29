# Prüfstände vergleichen und Befunde nachverfolgen

[English](../../en/engineering/review-states.md) | [Deutsch](pruefstaende.md)

**Stand 25.12.2026 · Stufen 1 bis 5 umgesetzt.** Der Betrachter für zwei Stände gehört zur
Produktform (2). Prüfrunden mit Verlauf, die Konzentration auf Änderungen und ein Hinweis auf
geänderte Vorgaben sind beauftragt (72). Maßgeblich bleiben das
[Entscheidungsprotokoll](entscheidungen.md) und die [Katalogregeln](katalog.md).
[Die sechs fachlichen Entscheidungen](#fachliche-entscheidungen) stehen in Eintrag 94.
Der [Ablauf](#ein-vergleich-und-eine-folgeprüfung), die [Architektur](#architekturvorschlag)
und die [Abnahmefälle](#umsetzung-und-abnahme) sind Vorschläge, soweit keine Entscheidung genannt ist.

## Umgesetzt in Stufe 1 und 2

- [Der Kern](../../../packages/core/src/review.ts) liefert die Gründe für veraltete
  Urteile und Entscheidungen zusammen mit der geltenden Prüfung.
  [review-history.ts](../../../packages/core/src/review-history.ts) hält diese Beurteilung
  am Stand fest und ordnet Beobachtungen nach Revision.
- [Der Dienst](../../../apps/service/src/project.ts) prüft vor dem Festhalten die
  eingelesenen Dateien und die Auswahl erneut. Die [Ablage](../../../apps/service/src/review-store.ts)
  veröffentlicht Entscheidung, Stand und Verlauf gemeinsam. Bei abgebrochenen, zurückgestellten oder
  fehlgeschlagenen Punktprüfungen hält der Verlauf nur Ausgang, Auftrag und betroffene
  Punkte bzw. Gruppe fest. Die Daten bleiben im Projektordner von ainalyxr. Das ZIP
  enthält die veröffentlichten Einträge samt früheren Zitaten.
- Unter [Stand](../handbuch.md#prüfstände-und-befundverlauf) sind benannte und automatische
  Stände und der Befundverlauf bis zur gewählten Revision verfügbar (94, 95).
  Web und Desktop verwenden `GET /api/states`, `POST /api/states` und `GET /api/history`
  mit optionaler Standkennung `state`. Änderungen an Urteilen und Entscheidungen laufen
  über `POST /api/review`. Beide Schreibwege erwarten Projekt, Revision, Grundlage und Vorgangskennung.

## Umgesetzt in Stufe 3

[Prüfstände vergleichen](../handbuch.md#prüfstände-vergleichen) ist ein lesender Vorgang.
[comparison.ts](../../../packages/core/src/comparison.ts) vergleicht die beiden Endpunkte.
Dateiinhalt, Auswahl, Importe, Wirkungen, Vorgaben, Prüfpunkte, Befunde und Entscheidungen
bleiben getrennt. Nur neuere Stände enthalten die erfassten Importkanten, Wirkungen,
Testauswahl, Paketlücken und Einzelvergleiche der Einstufungsfragen. Eine unbekannte
Grundlage bleibt sichtbar. Auch bei positiven Treffern bleiben die Lesegrenzen maßgeblich.

- `POST /api/compare` erhält Projekt, Revision, Grundlage, linke Standkennung und rechts
  eine weitere Kennung oder `null` für den eingelesenen Arbeitsstand. Der Dienst erstellt
  den Arbeitsstand mit derselben Funktion wie beim Speichern. Er prüft alle veröffentlichten
  Revisionen und behält für den Vergleich nur die benötigten Dateilisten.
- `POST /api/compare/file` erhält eine Vergleichskennung und eine Zeilennummer aus der
  Dateiliste. Der Dienst ermittelt den relativen Pfad selbst. Als Ersatz für Git kann
  der Prüfer je Seite einen Ordner angeben. [compare-source.ts](../../../apps/service/src/compare-source.ts)
  prüft reguläre Dateien, Lesegrenze und Hash. Nur bei zwei passenden Texten erhält
  der schreibgeschützte [Betrachter](../../../apps/ui/src/app/diff.component.ts) beide Seiten.

## Umgesetzt in Stufe 4

[Die Folgeprüfung](../handbuch.md#folgeprüfung) setzt die Entscheidungen 94 und 96 um.
[cycles.ts](../../../packages/core/src/cycles.ts) prüft Aktionen gegen Bezug und heutigen
Maßstab. Der Dienst verarbeitet Start, Ende, Zuordnung, Rücknahme, Nachprüfung und
Behebung über `POST /api/cycles`. Die Aktion wird nach Prüfung von Projekt, Vorgang,
Grundlage, Revision und Dateien im selben Verlauf wie die Urteile veröffentlicht.
`POST /api/review` schließt den Durchgang zusammen mit Entscheidung und Prüfstand ab.
Das Öffnen des Projekts stellt den laufenden Durchgang wieder her.

- Antworten tragen die Durchgangskennung. Bei einem Wechsel bleiben späte Ergebnisse beim
  ursprünglichen Auftrag. Die Abdeckung folgt den heutigen Dateimengen und unterscheidet
  weiter gültige Antworten, wiederholte Gruppen, Auslassungen und abgebrochene Aufträge.
  Manuelle Nachprüfungen tragen Bereich, Grenzen, Dateihashes und Maßstab.
- Beobachtungen behalten ihre Kennungen und Urteile. Neue Meldungen werden dem Prüfer zur
  Zuordnung angeboten. Auch verschobene Zitate verlangen diese Entscheidung. Wer sie
  zurücknimmt, gibt einen Grund an. Davon abhängige Behebungen verlieren ihre Wirkung.
- [review.ts](../../../packages/core/src/review.ts) prüft die Belege und die Sperren.
  Die Revision der Bestätigung zählt auch bei identischen Zeitstempeln. Eine anschließende
  Einzelentscheidung hält fest, welche Bestätigung berücksichtigt wurde.

**Auslegung.** Der Prüfer verantwortet den Inhalt der geprüften Stelle und den Umfang
seiner Nachprüfung. Die App prüft den Dateistand und ob die Zeile existiert. Für eine
Entfernung verlangt sie einen belegten früheren Pfad ohne heutige Leselücke. Da die
Aufrufer im Freitext beschrieben sind, bindet sie die Bestätigung vorsorglich an alle
Dateien im heutigen Codeumfang. Bei einem nicht mehr gelisteten Pfad prüft der Dienst
zusätzlich die Existenz, ohne den Dateiinhalt zu lesen oder Links zu folgen. Externe
Belege werden ausschließlich über ihre Version
gebunden. Ein offener Zuordnungsvorschlag verhindert „nicht wiedergefunden“.

## Umgesetzt in Stufe 5

[Die Auswertung](../../../packages/core/src/cycle-report.ts) führt die Beobachtungen
eines Befunds nur bei bestätigter Zuordnung am selben Prüfpunkt zusammen (97).
Offene Zuordnungen zählen gesondert. Die Zeilen trennen KI-Aussagen, geprüfte
Fundstellen, menschliche Urteile, Nachprüfungen und Belege. Die Abdeckung enthält
auch ausstehende und abgebrochene Prüfungen sowie ausgelassene Gruppen.

- Im laufenden Durchgang berechnet der Kern das Ergebnis aus dem Arbeitsstand. Bei
  jedem Abschluss schreibt der Dienst es zusammen mit dem Abschlussereignis in eine
  Revision. Das gilt auch beim Ende ohne Entscheidung. Bei früheren Abschlüssen ohne
  diese Auswertung bleiben nur die damals festgehaltenen Angaben verfügbar.
- `GET /api/cycles` und `GET /api/report` nehmen optional die Durchgangskennung
  `cycle` entgegen. Die App bindet ihre Auswahl an Projekt, Revision und Grundlage.
  [Dieselbe Ansicht](../../../apps/ui/src/app/cycle-report.component.ts) zeigt
  das Ergebnis in Übersicht, Prüfbogen und PDF getrennt vom aktuellen Arbeitsstand.
- Das Aktionsprotokoll bleibt in der App und im ZIP. Die Projektliste ermittelt
  Dateizahl und unkomprimierte Größe aus derselben Auswahl wie der Export. Ein
  beschädigter Verlauf sperrt den Export. Gelöschte externe Belege hinterlassen
  ausschließlich Versionsangaben. Löschen erfasst auch Prüfstände und Durchgänge.

## Was ein Prüfer nach der nächsten Lieferung wissen will

1. Welche Dateien und fachlichen Vorgaben haben sich seit meiner letzten Prüfung geändert?
2. Welche früheren Urteile gelten noch, was muss ich erneut ansehen und warum?
3. Was ist aus jedem Befund geworden und worauf stützt sich die Aussage darüber?

Der Vergleich liefert die Änderungen. Die Folgeprüfung hält fest, was davon tatsächlich
untersucht wurde. Beide verwenden dieselben Belege. Ein Prüfer kann eine Folgeprüfung auch
bei gleichem Code beginnen, etwa nach einer geänderten Anforderung oder einem neuen Testbericht.

### Ausgangslage vor Stufe 1

| Stelle | Bisheriges Verhalten | Lücke vor Stufe 1 |
| --- | --- | --- |
| [Project.visit](../../../apps/service/src/project.ts) und `besuch.json` | Jedes Öffnen vergleicht mit dem letzten Besuch und schreibt den neuen Bezugspunkt (81). | Die Prüfung vor drei Besuchen bleibt nicht wählbar. |
| [reviewOf und changedReview](../../../packages/core/src/review.ts) | Prüfen Geltung, Urteile, Regel und Entscheidung am heutigen Stand. Ein bestätigter Befund wirkt auch aus einer früheren Antwort. | Zurückgenommene und ersetzte Urteile lassen sich damit allein nicht rekonstruieren. |
| [withAnswers und withGroupAnswers](../../../packages/core/src/review.ts) | Ersetzen die betroffenen offenen KI-Befunde. Beurteilte Befunde und übernommene Kommentarhinweise bleiben. | Ein zwischen zwei Abschlüssen entstandener offener Befund kann vor dem nächsten Abschluss verschwinden. |
| [Projektablage](../../../apps/service/src/store.ts) | Das Projekt hat eine pfadbezogene Kennung. Export und Löschen erfassen seinen Datenordner (31). | Ein zweiter Quellordner ist noch kein gemeinsamer Prüfverlauf. |

**Gegenprobe vor Stufe 1.** Bei CX2 mit erfundenen Daten ein „erfüllt“ setzen,
danach einen Treffer als „stimmt“ beurteilen. Eine neue Antwort ohne Treffer nach einer
Dateiänderung lässt den bestätigten Befund als früher und veraltet stehen. Er sperrt weiter
„erfüllt“. Derselbe Ablauf mit offenem Treffer entfernt diesen aus der Arbeitsliste.
Ändert man dagegen auf der ursprünglichen Grundlage „stimmt“ in „stimmt nicht“, zählt
das frühere „erfüllt“ wieder. Das entspricht der heutigen Bedeutung der Urteile. Eine
spätere Behebung braucht daher eine eigene Handlung.

## Fachliche Entscheidungen

Die hervorgehobenen Regeln entsprechen [Entscheidung 94](entscheidungen.md#94-prüfstände-und-befunde-in-der-folgeprüfung).
Darunter stehen die Begründungen und Vorschläge zur Umsetzung.

### 1. Wann entsteht ein Prüfstand?

**Manuell mit Namen und automatisch bei jeder Entscheidung „darf“ und „darf nicht“.**

Ein manueller Stand ist schon vor der Einstufung möglich (95). Auch eine Ablehnung ist ein wichtiger
Bezugspunkt für die nächste Lieferung. Das bloße Öffnen aktualisiert weiter nur den Besuch.
Eine Rücknahme bleibt als spätere Handlung sichtbar. Der damalige Stand bleibt lesbar.

### 2. Wie kommt der frühere Text in den Betrachter?

**Früheren Quelltext aus lokalem Git oder einem zweiten Ordner nur bei passendem Hash
anzeigen. Sonst bleibt der Vergleich auf Dateiebene. Keine zusätzlichen Quelltextkopien.**

Den zum Stand gehörenden lokalen Git-Inhalt oder dieselbe relative Datei aus einem
ausdrücklich gewählten zweiten Ordner prüfen. Dieser Ordner liefert ausschließlich Text
für den Vergleich. Er übernimmt weder Urteile noch die Projektkennung. Wurde eine lokale
Änderung nie in Git oder anderweitig gesichert, kann der frühere Text dauerhaft fehlen.

[git.ts](../../../apps/service/src/git.ts) liefert die vollständige lokale Objektkennung
und liest reguläre Dateien bis zur Textgrenze. Nur bekannte Pfade,
kein Checkout, Nachladen, Filter, Hook oder externes Vergleichsprogramm. Dieselben Lesegrenzen
wie beim Einlesen gelten auch für den zweiten Ordner. Keine Pfade außerhalb des gewählten
Ordners nachladen. Links, Submodule und ignorierte Dateien bleiben ausgeschlossen. SHA-256
vor der Dekodierung prüfen. Bei Abweichung, fehlendem Inhalt oder Binärdatei den Grund
zeigen. Auch Änderungen nur an Kodierung oder Zeilenenden kenntlich machen. Beide Textseiten
in Monaco schreibgeschützt, ohne Speichern, Befehle zum Übernehmen oder aktive Links.

### 3. Wann ist es derselbe Befund?

**Nur eine fortgeführte Befund-ID bei passendem Prüfpunkt automatisch zuordnen.
Neue KI-Treffer und verschobene Fundstellen erfordern eine Bestätigung.**

Ein mitgeführter Altbefund ist kein erneuter Treffer. Beim Zuordnen den
Prüfpunkt samt Maßstab, alte und neue Zitate, Hashes, Pfade, Gruppen und unklare Stellen
nebeneinander zeigen. Titel, B-Nummer, Pfad, Zeit und ähnliche Formulierungen genügen
jeweils allein nicht. Bei geänderter Bedeutung des Prüfpunktes lediglich auf den früheren
Befund verweisen.

Der Prüfer kann zuordnen, getrennt lassen oder vertagen. Nur eine wirksame Zuordnung je
Beobachtung, mehrere Beobachtungen je Befund. Alle ursprünglichen IDs und B-Nummern bleiben
auffindbar. Neue unklare Treffer separat zählen, bis eine Zuordnung geklärt ist. Eine
falsche Zuordnung durch eine dokumentierte Rücknahme berichtigen. Jede davon abhängige Bestätigung
erneut prüfen. Ein früherer Bericht behält den damaligen Stand. Eine Zuordnung überträgt
kein Urteil auf einen neuen Treffer.

### 4. Was belegt eine Behebung?

**Der Prüfer bestätigt die Behebung mit Begründung und aktuellem Beleg.**

Das kann eine am jetzigen Inhalt geprüfte Stelle sein, die dokumentierte Entfernung
samt Kontrolle der übrigen Aufrufer oder ein dem Stand
zugeordneter externer Nachweis. Nach Entscheidung 111 kann auch ein einzelnes
aktuelles und tragfähiges Testergebnis desselben Prüfpunkts die Behebung belegen.
Die App prüft die Bindung an Dateien, Maßstab und
Belegversion. Der Prüfer verantwortet den Schluss. Ein externer Nachweis bleibt eine
Angabe des Prüfers. Die App führt keine Tests des Projekts aus. Eine weitere KI-Antwort
ist dafür entbehrlich.

Bei geändertem Beleg, geänderter tragender Datei oder aufgehobener Zuordnung die Bestätigung
als veraltet zeigen und die Wirkung neu bewerten. Eine erneute Meldung als möglichen
Rückfall zeigen. Erst eine bestätigte Zuordnung und das menschliche Urteil über das
Fortbestehen machen daraus einen bestätigten Rückfall. Die frühere Behebung bleibt sichtbar.

### 5. Wann endet die Sperre durch „stimmt“?

**Eine bestätigte Behebung hebt nur die Sperre dieses Befunds auf. Das frühere „stimmt“
bleibt erhalten. Für „erfüllt“ braucht es ein neues Punkturteil.**

Alle anderen bestätigten Befunde behalten ihre Wirkung.
Ohne gültige Behebung gilt weiter die heutige Regel samt den begründeten Ausnahmen
„nicht anwendbar“ und „Restrisiko akzeptiert“. Für ein anschließendes „erfüllt“ ist ein
neues Einzelurteil erforderlich. Das gilt auch bei unverändertem Dateihash. Die Bestätigung
darf weder ein früheres „erfüllt“ wieder aktivieren noch eine Sammelbestätigung ermöglichen.
Das frühere Punkturteil bleibt sichtbar. Ein ausdrücklich gesetztes „nicht erfüllt“ bleibt
bestehen, bis der Prüfer es ändert.

Der Kern braucht dafür eine gemeinsame Funktion für wirksame bestätigte Befunde und einen
Vergleich zwischen der Revision der Behebung und der letzten Einzelentscheidung. Eine
veraltete Bestätigung lässt die Sperre im noch geltenden Punkt wieder greifen. Entfällt der
Punkt, bleibt der Vorgang historisch. Der Abschluss berücksichtigt Änderungen dieser Wirkung
in seiner Grundlage. Das ergänzt die bisherige Regel aus 36 und 92.

| Abfolge an einem Pflichtpunkt ohne Ausnahmeregelung | Wirkung auf „erfüllt“ |
| --- | --- |
| P war „erfüllt“. Danach wurden zwei Befunde bestätigt. | Gesperrt durch beide Befunde. |
| Eine neue Antwort nennt keinen der beiden. | Beide Sperren bleiben bestehen. |
| Der Prüfer bestätigt die Behebung des ersten. | Der zweite sperrt weiter. |
| Der Prüfer bestätigt auch die zweite Behebung. | „Erfüllt“ ist wieder wählbar. Das alte Urteil zählt weiterhin nicht. |
| Der Prüfer setzt „erfüllt“ erneut. | P zählt, solange die Grundlage gültig ist. Der Abschluss bleibt eine eigene Entscheidung. |
| Der Beleg zur ersten Behebung wird zurückgezogen. | Die erste Sperre greift wieder. Der zweite Befund bleibt behoben. |

### 6. Was gilt in der nächsten Folgeprüfung weiter?

**Gültige Punkturteile zählen weiter. Die Folgeprüfung braucht eine eigene Abschlussentscheidung.**

Das gilt auch bei identischem Code. Die alte Entscheidung bleibt
bei ihrem Stand. Ein bloßer Vergleich hat diese Wirkung nicht. Die App unterscheidet
„Regel erfüllt“, „in dieser Folgeprüfung noch nicht entschieden“ und die frühere Entscheidung.
Ein früherer Bezug A dient der Orientierung. Ein neuer Durchgang auf Basis A verwendet die
aktuellen Urteile und lädt keine überholten Urteile aus A zurück.

## Ein Vergleich und eine Folgeprüfung

Ein **Prüfstand** hält die gelesenen Dateien, den Prüfmaßstab und die bis dahin vorliegenden
Ergebnisse eines Projekts fest. Er kann Lücken enthalten. Ein **Arbeitsstand** ist die zuletzt
eingelesene, noch veränderliche Sicht. Die App zeigt den Einlesezeitpunkt. Ein **Vergleich**
liest zwei Stände desselben Projekts in der gewählten Richtung. Eine **Folgeprüfung** ist die
Arbeit ab einem bewusst gewählten Prüfstand. Sie kann viele Fragerunden (84), Gruppen (90),
Verbrauchsläufe (89) und rein manuelle Prüfungen umfassen.

1. Auf „Wo Sie stehen“ steht neben „Seit dem letzten Öffnen“ ein wählbarer Vergleich.
   Links steht der Bezug, rechts der Arbeitsstand oder ein weiterer gespeicherter Stand.
   Name, Datum, kurzer Kennungsteil und damalige Entscheidung unterscheiden gleichnamige Stände.
2. Die Übersicht trennt **Änderungen am Projekt**, **geänderten Maßstab**, **Folgen für die
   Prüfung** und **Befunde**. Von einem Grund geht es zum Prüfpunkt und von dort zur
   betroffenen Datei oder zum Beleg. Die Gegenrichtung zeigt, welche Punkte eine Datei stützt.
3. „Folgeprüfung beginnen“ fixiert den Bezug und zeigt die betroffenen Punkte samt Lücken.
   Der Prüfer wählt, was er jetzt bearbeitet. Die Auswahl filtert die Arbeit, der volle
   Pflichtplan bleibt sichtbar. Ein anderer Vergleich verschiebt den Bezug der laufenden
   Folgeprüfung nicht. Zum Wechsel den bisherigen Durchgang abschließen oder ausdrücklich
   beenden und die noch offenen Arbeiten festhalten.
4. Eine neue Antwort, eine manuelle Prüfung und ein Urteil sind getrennte Schritte.
   Für KI-Fragen gelten die vorhandenen Schätzungen, Modellgrenzen, Promptansicht,
   Bestätigung und Laufgrenzen. Ganze heutige Fragen bzw. Gruppen bleiben die Einheit.
   Der Vergleich schickt weder frühere Quellen noch Notizen an ein Modell.
5. Die Gegenüberstellung zweier gespeicherter Stände ist schreibgeschützt. „A mit C“
   vergleicht die Endpunkte direkt. Der Verlauf zeigt zusätzlich die Zwischenschritte in B.
   Ein Wechsel von rechts und links ändert weder Verlauf noch Urteile.

### Was sich geändert hat und was es bedeutet

Die [Abhängigkeitsmatrix](abhaengigkeitsmatrix.md) bleibt die Grundlage.
Für jede Zeile liefert der Kern beide Werte, einen maschinenlesbaren Grund, betroffene
Kennungen und die Herkunft. Eine unbekannte Seite bleibt als solche sichtbar.

| Vergleich | Auswirkung auf die Folgeprüfung |
| --- | --- |
| Pfad und Hash der gelesenen Bytes, Lesbarkeit, Aufnahme in den Umfang | Neu, geändert, unverändert und weggefallen getrennt von abgewählt, nicht lesbar und zuvor unbekannt. „Entfernt“ nur bei belegtem Wegfall. Ein Git-Wechsel allein veraltet kein Urteil. |
| Gleicher Hash an anderem Pfad | Abgang und Zugang für die Gültigkeitsprüfung. Als mögliche Verschiebung anzeigen, bei mehreren Kopien alle Kandidaten kenntlich machen. |
| Fakten, Importe und Wirkungen nach außen | Auch neu hinzugekommene Belegdateien vor jeder Anzeigegrenze zählen. MI2 berücksichtigt den gesamten Importgraphen. Ein über einen Import erreichbarer Nachbar ist ein Hinweis zum Nachsehen. Erst eine tatsächlich veränderte Grundlage entwertet das Urteil. |
| Vorgabetext, Auswahl bei GD0, Annahme oder Frage geändert | Eigener Hinweis „Prüfmaßstab geändert“. Annahme, GD-Punkte und mitgesendete Anforderungen für UB und DO getrennt vergleichen. Eine abgeschwächte Vorgabe belegt keine Behebung. |
| Einstufung, Zielkatalog, Standort, Pflichtmenge | S13 und erneute Festlegung gesondert ausweisen. Punkte hinzugekommen, entfallen oder mit geänderter Regel nennen. Unberührte Punkte nach 92 erhalten. |
| Andere Dokumentationsauswahl, Paketlücke oder Testgrundlage | Auch außerhalb des Codeumfangs die eigene Auswahl und die Lesegrenzen des jeweiligen Punktes prüfen. Ein geändertes Regelergebnis kann die Entscheidung veralten lassen. |
| Neue KI-Antwort, geänderter externer Beleg oder neuer Kommentar | Spätere Abweichung als Hinweis, Belegänderung nach 92 und tatsächlichen Kommentar- oder Sichtungskontext nach 93 getrennt behandeln. |
| Maßstab oder Beleg aus älteren Daten fehlt | Ungeprüft mit Grund anzeigen. Keinen heutigen Wert rückdatieren. Ein früher unbekannter Umfang erlaubt keine vollständige Aussage über hinzugekommene Dateien. |

Zwei Vergleiche bleiben auseinander. Der Unterschied A → B erklärt die Änderung seit A.
Ob ein Urteil in B gilt, ergibt sich aus **seiner eigenen** gespeicherten Grundlage gegen B.
Ein in A schon veraltetes Urteil wird durch zwei identische Dateilisten nicht aktuell.
Ein in B nach der Änderung neu gesetztes Urteil kann bereits wieder gelten.

## Vom ersten Hinweis bis zur Nachprüfung

Eine **Beobachtung** ist ein einzelner ursprünglicher Treffer mit seiner Herkunft, Aussage,
Fundstelle und Zitatprüfung. Ein **Befund** bündelt die ihm zugeordneten Beobachtungen über
die Zeit. Eine **Station** hält eine Handlung oder ein Ergebnis mit Bezug auf die damals
gültige Grundlage fest. Auch eine gültige Antwort mit null Treffern erzeugt eine Station
zur Prüfung. Sie erfindet keine Beobachtung.

| Getrennt führen (72, 73) | Beispiel | Welche Aussage sich daraus ableiten lässt |
| --- | --- | --- |
| Ausführung | Gruppe G1 beantwortet, G2 wegen Laufgrenze zurückgestellt | Nur der Aufruf für G1 ist abgeschlossen. ainalyxr führt keinen Projektcode aus. |
| Beleg | Zitat an der Stelle bestätigt, anderswo gefunden oder unbelegt | Im ersten Fall ist der Wortlaut an der angegebenen Stelle geprüft. Die Schlussfolgerung bleibt eine KI-Aussage. |
| Bearbeitung | Zuordnung vorgeschlagen, bestätigt, abgelehnt, Behebung zur Prüfung vorgelegt | Die Arbeit am Befund ist nachvollziehbar. Ein Vorschlag lässt den bisherigen Befund unverändert. |
| Entscheidung | Prüfer hat „stimmt“ mit Datum gesetzt | Gilt für den angegebenen Befund auf seiner Grundlage. Punkturteil und Abschluss bleiben eigene Entscheidungen. |

Bei einer fehlenden Angabe steht „unbekannt“. Ein abgebrochener, verworfener oder
ausgefallener Aufruf liefert keinen Befundvergleich. Die Antwortregeln bleiben unverändert.
Die [Gegenprüfung](gegenpruefung.md) hält KI-Widerspruch und geprüfte Fundstelle
getrennt fest (98). „Stimmt nicht“ beurteilt die ursprüngliche Aussage.
„Behebung bestätigt“ hält fest, dass ein zutreffender Befund später behoben wurde.

### Abdeckung zuerst feststellen

Für jeden Prüfpunkt die heutige Aufgabe bestimmen. Bei Gesamtfragen zählen die tatsächlich
erforderlichen Dateien, bei Gruppen die heutigen Dateimengen, bei DO die Dokumentation.
Je Aufgabe werden Ausführung, verwendete Dateien samt Hashes, Maßstab, genannte Auslassungen
und die Herkunft des Ergebnisses ausgewiesen. Für manuelle Prüfungen dokumentiert der Prüfer
den untersuchten Gegenstand und die Grenzen. Eine Dateiansicht allein zählt nicht.

- **Erneut geprüft** setzt eine abgeschlossene Prüfung in diesem Durchgang auf passender
  Grundlage voraus. Eine alte, weiter gültige Antwort steht als „weiter gültig“ daneben.
- **Teilweise geprüft** nennt die fehlenden Gruppen, nicht gesendeten Dateien, gekürzten
  Bereiche oder ausdrücklich nicht untersuchten Aspekte. Eine geänderte Gruppeneinteilung
  wird anhand ihrer Dateien verglichen. Eine ältere Gesamtantwort füllt keine Gruppenlücke.
- **Nicht erneut geprüft** nennt den Grund, etwa abgewählt, noch offen oder abgebrochen.
  Fehlen Daten für diese Einordnung, bleibt die Abdeckung **ungeprüft**.
- **Entfallen** bezeichnet einen früheren Prüfpunkt außerhalb des heutigen Plans. Die
  Entscheidung bleibt im Verlauf. Das Ausscheiden beweist keine Korrektur am Code.

Für „nicht wiedergefunden“ muss die erneute Prüfung **diesen** Befund auf dem passenden
Maßstab und im relevanten Bereich abdecken. Dazu gehören die alten Fundstellen oder ihre
bestätigten Nachfolger und die dafür nötigen Zusammenhänge. Bei unbekannter Eingrenzung
ist der ganze heutige Punkt erforderlich. Bleiben Lücken, eine unklare Aussage, eine
abweichende Vorgabe oder ungeklärte Kandidaten, nennt die App diese. Eine gültige leere
Trefferliste allein genügt ebenso wenig wie die bloße Abwesenheit einer Datei.
Ein aktueller positiver Treffer bleibt auch bei lückenhafter übriger Prüfung sichtbar.

### Beispiel für einen Bericht

Erfundene Folgeprüfung einer Anwendung mit Netzwerkzugriff. A war die erste Lieferung,
B die Nachlieferung. Die übrigen Pflichtpunkte sind hier weggelassen.

| Befund | Was im Vergleich A → B vorliegt | Aussage in B |
| --- | --- | --- |
| B1 · CX2 | Der Prüfer hat den Wegfall eines unerlaubten Sendewegs am geänderten Aufrufer geprüft und die Behebung begründet bestätigt. | Behebung bestätigt. Das Urteil am Punkt wird gesondert behandelt. |
| B2 · RE1 | Eine neue Meldung zur gleichen fehlenden Fehlerbehandlung in einer verschobenen Datei ist zugeordnet. Der Prüfer bestätigt das Fortbestehen. | Weiterhin vorhanden. Beide Fundstellen sind mit ihrem jeweiligen Stand erreichbar. |
| B3 · DF1 | Die erneute Prüfung deckt den früheren Datenweg ab. Kein neuer Treffer, keine offene Zuordnung. | Nicht wiedergefunden. Das frühere „stimmt“ bleibt wirksam. |
| B4 · RE2 | Eine erstmals gemeldete Beobachtung zu einem anderen Problem ist noch unbeurteilt. | Neu gemeldet. Ob der Fehler erst in B entstand, ist unbekannt. |
| B5 · MA1 | Nur Gruppe G1 wurde wiederholt. Der Befund betrifft G2. | Nicht erneut geprüft. MA1 insgesamt ist teilweise geprüft. |

Der Bericht trennt **vier frühere Befunde** und **einen neuen**. Eine zweite Beobachtung zu
B2 zählt bei den Beobachtungen, beim Befund nur einmal. Pro früherem Befund gibt es eine
Ergebniszeile, auch bei unbekannter Abdeckung oder entfallenem Punkt. Offene Zuordnungen
erscheinen gesondert. Hinweise auf geänderte Vorgaben und die gesamte Liste der nicht erneut
geprüften Punkte bleiben auch im gefilterten Vergleich erreichbar. Die Freigaberegel wird
über alle heutigen Pflichtpunkte ausgewiesen. Die fünf Zeilen erlauben keine Aussage über
die Freigabe.

## Architekturvorschlag

### Daten und Identitäten

| Objekt | Inhalt und Lebensdauer |
| --- | --- |
| `ReviewState` | Unveränderliche Kennung, Projektkennung, Name, Anlass, Zeitpunkt, Schema- und Regelversion, Sprache, zuletzt enthaltene Revision, Verweise auf Dateiliste, Maßstab und damaliges Ergebnis. Der Name dient allein der Anzeige. |
| `FileManifest` | Pro bekanntem relativen Pfad die vorhandenen Werte für SHA-256 der Bytes, Textlesbarkeit, Rolle und Auswahl sowie bekannte Lese- und Auslassungsgründe. Zusätzlich allgemeine Erfassungsgrenzen und optional der vollständige lokale Git-Objektname. |
| `ReviewStandard` | Einstufung mit Bestätigung und Antwortenvergleich, Schutzbedarf, Bedrohungsannahme, Zielkennung, Kataloghash, Standort, Vorgabenauswahl und Annahme. Pro Punkt Geltung, Pflicht, fachlicher Vergleichswert, tragende Dateien und relevante Fakten. |
| `ReviewResult` | Damalige Antworten und Urteile mit ihren eigenen Grundlagen, damalige Gültigkeit und Gründe, damaliges Regelergebnis, Entscheidung und Grenzen. Referenzen auf unveränderliche Inhalte. Keine Verweise auf später überschriebene Fassungen in `review.json`. |
| `ReviewCycle` | Eigene ID, Bezug auf einen Prüfstand, Startrevision, Auswahl und Ende. Der Bezug bestimmt den Vergleich. Die Startrevision bestimmt, was in diesem Durchgang geschehen ist. |
| `Finding` | Stabile Befund-ID innerhalb des Projekts, B-Nummer, ursprünglicher Prüfpunkt mit Maßstab und erste Beobachtung. Die weitere Zuordnung ergibt sich aus dem Verlauf bis zur Zielrevision. |
| `Observation` | Eindeutige ID, ursprüngliche B-Nummer und Herkunft aus Antwort, Gruppe oder Kommentar, Punkt, Maßstab, Aussage, Originalstellen, Zitatprüfung und damalige Hashes. |
| `HistoryEntry` | ID, fortlaufende Projektrevision, Zeitpunkt, Durchgang, Art, betroffene IDs, damalige Grundlage und erforderliche Begründung. Verknüpfungen, Korrekturen und Rücknahmen erweitern den Verlauf. |
| `Coverage` | Pro Aufgabe die erwartete und tatsächlich untersuchte Menge, Herkunft, Auslassungen und Abbruchgrund. Aufruf und Ergebnis referenzieren denselben vorab festgehaltenen Auftrag. |

Der **Inhalt** und die **Identität** eines Standes sind unabhängig. Zwei Prüferentscheidungen
bei identischen Dateien erhalten verschiedene IDs. Identische unveränderliche Inhalte können
sich Speicher teilen. Für Vergleichswerte sortiert der Kern Mengen und Objektschlüssel
sprachunabhängig, bewahrt bedeutende Reihenfolgen und unterscheidet „fehlt“ von „leer“.
Der Dienst berechnet die Hashes über die versionierte Darstellung. Übersetzte Meldungen,
Anzeigereihenfolge, Git-Kürzel und Dateinamen allein identifizieren keinen Stand. Bei
unvergleichbaren Regelversionen bleibt die frühere Auswertung lesbar, der Unterschied offen.

### Wo die Regeln liegen

- **[Kern](../../../packages/core/src/review.ts)**. Die Vergleiche aus `reviewOf`,
  `basisOf`, `verdictChanges`, `decisionChanges` und [review-basis.ts](../../../packages/core/src/review-basis.ts)
  als gemeinsame reine Funktionen nutzen. Gründe als Schlüssel mit Parametern zurückgeben.
  `compareStates(left, right)` vergleicht Endpunkte, `coverageOf(cycle, tasks, entries)`
  ermittelt die Abdeckung und `findingHistory(entries, revision)` liefert den Verlauf bis
  zur gewählten Grenze. Die aktuelle Freigaberegel bleibt an einer Stelle in `reviewOf`.
  Anzeige, Einzelurteil, Sammelbestätigung und Abschluss verwenden dieselben wirksamen Befunde.
- **[Dienst](../../../apps/service/src/project.ts)**. Ein eigener Baustein für die Ablage
  koordiniert alle geöffneten Instanzen desselben Projekts. Er liest vollständige Grundlagen,
  validiert IDs und Revisionen und speichert Änderungen samt Station. Auch
  `withAnswers`, `withGroupAnswers`, `withHint` und das Zurücknehmen eines Hinweises laufen
  darüber. Die Geschichtsschreibung erst beim nächsten Abschluss käme zu spät.
- **[Beide Hosts](../../../apps/service/src/application.ts)**. Dieselben Anwendungsaufrufe
  über HTTP und den [Desktop-Vertrag](../../../apps/desktop/src/contract.ts).
  Das Fenster bekommt nur die ausgewählten Daten. Keine Dateisystemrechte und kein neuer Port.
- **[Oberfläche](../../../apps/ui/src/app)**. Angular zeigt den Vergleich schrittweise an.
  Dateilisten und Verläufe seitenweise laden, den Zeilenvergleich erst für die angeforderte
  Datei. Veraltete Antworten nach Projekt-, Stand- oder Dateiewechsel verwerfen. Ein gemeinsames
  Anzeigemodell speist Prüfbogen und PDF in beiden Sprachen.

### Dienstgrenze

Vorgeschlagene Operationen unter `/api`. Der Dienst bindet jeden Aufruf an das geöffnete
Projekt. Die Antwort nennt immer die verwendete Revision. Schreibende Aufrufe erwarten
zusätzlich die dem Prüfer angezeigte Revision und eine eindeutige Vorgangskennung.

| Operation | Vertrag |
| --- | --- |
| `GET /states`, `POST /states` | Kurzliste bzw. benannten Stand aus der überprüften Arbeitsgrundlage anlegen. |
| `POST /compare` | Zwei Stand-IDs oder eine ID und eine Arbeitsrevision liefern Unterschiede, Folgen und Grenzen. Nur lesend, ohne Änderung von `besuch.json`. |
| `POST /compare/file` | Vergleichskennung und Dateiindex aus diesem Vergleich liefern geprüfte Textseiten oder je Seite einen Ausfallgrund. Keine freien Dateipfade oder Git-Ausdrücke aus dem Befund. |
| `POST /cycles` | Durchgang mit festem Bezug beginnen oder ausdrücklich beenden. Wiederaufnahme lädt denselben Durchgang. |
| `GET /history`, `POST /history` | Verlauf bis zur Zielrevision lesen bzw. typisierte Aktion für Zuordnung, Nachprüfung oder Korrektur prüfen. Der Dienst erzeugt den Eintrag selbst. |
| `POST /review`, `POST /check`, `GET /report` | Vorhandene Wege für Urteile, Prüfungen und Bericht erweitern. Ein Vergleich allein startet keinen Auftrag. |

### Konsistenz und Speicherung

1. **Lesen.** Den eingelesenen Stand mit seinen Lücken und die gespeicherten Ergebnisse
   zusammenführen. Fehlende Einstufung und ausstehende Arbeiten ausdrücklich ausweisen.
   Vor dem Festhalten die relevante Auswahl, Dateihashes, Kataloge und Revision erneut
   kontrollieren. Bei einer Abweichung die betroffenen Pfade nennen und neu einlesen
   lassen. Ein Dateisystem ohne Momentaufnahme garantiert keinen gemeinsamen Zeitpunkt
   aller Dateien. Der Stand bezeugt die erfassten Bytes und den Lesezeitraum.
2. **Schreiben.** Unter einer projektweiten Schreibsperre die erwartete Revision prüfen.
   Ein zweiter Host mit demselben Datenordner muss dieselbe Sperre beachten. Bei
   konkurrierender Änderung Konflikt melden. Eine bereits übernommene Vorgangskennung
   mit gleicher Nutzlast liefert das vorhandene Ergebnis.
3. **Veröffentlichen.** Unveränderliche, inhaltlich adressierte Objekte unter
   `historie/objekte/` zuerst vollständig schreiben und prüfen. Eine erweiterte
   `review.json` enthält den Arbeitsstand und einen Verweis auf den letzten gültigen
   Verlaufseintrag samt Standverzeichnis. Eine atomare Umbenennung veröffentlicht beides.
   Ein Abschluss mit zugehörigem Prüfstand muss ganz gelingen oder ganz scheitern.
   Keine Selbstreferenz des Prüfstands auf die ihn veröffentlichende Datei.
4. **Späte Antworten.** Auftrag an Projekt, Durchgang, Punkt, Maßstab und tatsächlich
   gesendete Dateien binden. Vor Übernahme erneut prüfen. Eine verspätete Antwort wird
   ihrem ursprünglichen Auftrag zugeordnet und füllt keine neue Lücke. Verworfene Antworten
   bleiben ausschließlich unter `verworfen/`. Ein Abbruch vermerkt nur den Ausgang.
5. **Wiederanlauf.** Nur vom gültigen Verweis erreichbare, vollständige Objekte auswerten.
   Nach einem Abbruch verwaiste Dateien vom Export ausschließen. Bei unbekanntem Schema,
   falschem Hash oder fehlendem Eintrag die Lücke benennen und darauf beruhende Änderungen
   verweigern. Keine beschädigte Historie als leere Prüfung überschreiben.

**Übergang.** Der Dienst liest die alte `review.json` und das neue Format. Erst mit
der nächsten Änderung der Prüfung oder einem Prüfstand legt er die vorhandenen Ergebnisse
als erste Revision ab. Die Kennzeichnung `legacy` macht den unbekannten Vorlauf sichtbar.
Der frühere Leser `readReview` weist das neue Format zurück. Die Projektliste versteht
beide Formate. Die Suche nach der ersten Projektsprache lässt den Verlauf aus.
Der [Wechseltest](gegenpruefung.md) mit dem gebauten Dienst von `1c43114` prüft
auch das Schreiben aus der älteren Version. Installierte App-Pakete bleiben ungeprüft.

**Aufbewahrung.** Nur die für den Vergleich benötigten Ergebnisdaten aufbewahren.
Bei strukturierten Testbelegen gelten die Ausgabegrenzen aus Entscheidung 111. Beim
externen Beleg ausschließlich Vorhandensein, Punkt-ID und eine beim Ändern oder Entfernen
fortgeschriebene Kennung festhalten. Gelöschter Belegtext darf über Verlauf, PDF oder ZIP
nicht zurückkehren. Die aktuelle Angabe bleibt am Punkt. Keine Kopien von Prompts,
Zugangsdaten oder Umgebungsdateien. Ergebnisse können Zitate enthalten. Beim Export darauf
hinweisen, gültige Verlaufsdaten samt Prüfsummen einschließen, temporäre Dateien ausschließen.
Projektlöschung erfasst auch die Historie (31). Umfang und Speicherbedarf vorab anzeigen.

## Umsetzung und Abnahme

| Reihenfolge | Lieferbarer Schritt | Abnahmefälle mit erfundenen Daten |
| --- | --- | --- |
| 1 | Gemeinsame Vergleichsgründe im Kern und versionierte Ablage | A und B mit identischen Dateien, unterschiedlichen Urteilen und gleichem Namen bleiben unterscheidbar. Ein bereits veraltetes Urteil bleibt veraltet. Ein alter Datensatz ohne Grundlage bleibt ungeprüft. |
| 2 | Zustände und Verlauf gemeinsam schreiben, einschließlich bisher ersetzter offener Treffer | Zwei Antworten zwischen A und B, Wechsel von Gesamtfrage zu Gruppen und Rücknahme eines Kommentarhinweises erhalten alle Ursprünge. Doppelklick, konkurrierende Fenster, voller Datenträger und Abbruch beim Schreiben liefern höchstens einen vollständigen Abschluss. |
| 3 | Lesender Vergleich mit Auswirkungen und Zeilenansicht | Neue Netzstelle, gleichnamige GD-Frage mit anderem Sinn, geändertes TE4-Ziel, unverändertes EN2, abgewählte Dokumentation, identische Kopien und fehlender Git-Inhalt. Kein Ersatztext bei falschem Hash. |
| 4 | Folgeprüfung, Zuordnung und Behebung | Beispiel B1 bis B5 prüfen. Zusätzlich zwei bestätigte Befunde am selben Pflichtpunkt, eine widerrufene Zuordnung, später geänderter Beleg, Rückfall in C und ein in B erneut gesetztes Urteil. A bleibt unverändert. |
| 5 | Übersicht, Prüfbogen, PDF, Export und Löschen | Abbruch, nicht betrachtete Gruppe, veraltete Antwort nach Projektwechsel und fehlende Historienobjekte bleiben sichtbar. Kein entfernter Belegtext im Bericht oder Export. Dieselben Gründe und Zahlen auf Deutsch und Englisch. |

Die Kernfälle als Tabellentests, Speicherung und Aufträge mit dem
[Testclient](../../../apps/service/test/stand-in.mjs) und den sichtbaren Ablauf in der
[Desktop-Abnahme](tests.md#desktop-abnahme) prüfen. Die Stufen sind eine Reihenfolge für
die Entwicklung. Die Oberfläche sollte Prüfstände erst anbieten, wenn die zugehörigen
Beobachtungen zuverlässig erhalten bleiben. Das Zusammenfassen mehrerer Befunde
und der Paketimport bleiben eigene Aufträge (72).

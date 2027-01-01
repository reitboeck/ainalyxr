# Erster Prüfdurchlauf am Werkstattauftrag

[English](../../en/engineering/erstdurchlauf.md) | [Deutsch](erstdurchlauf.md)

Kann jemand, der Java lesen kann, eine offene Frage festhalten, ihren
Einfluss auf die Prüfung erkennen und den Einsatz begründet ablehnen?
Der [Desktop-Test](../../../apps/desktop/test/acceptance.ts) spielt diesen
Weg in Deutsch und Englisch mit je einem leeren Profil durch. Er prüft die
Bedienwege und ihre Folgen. Ob jemand die Zusammenhänge selbst erkennt,
bleibt Gegenstand der [moderierten Erprobung](erprobung.md).

## Fall und Prüfschritte

| Frage beim ersten Projekt | Handlung und erwartetes Ergebnis |
| --- | --- |
| Was weiß ich schon? | Im lokalen Interview Einsatz, Daten, möglichen Schaden und Zuständigkeit festhalten. Die Werkstatt will den letzten abgeschlossenen Auftrag auf einem Einzelplatz ohne Netz speichern. Besteht die Datei nach dem Schließen noch? Als entscheidende Frage zu S5 übernehmen. |
| Was verlässt den Rechner? | Vor der Sichtung Empfänger, vollständige `README.md`, gekürzte `pom.xml` und die ungeklärte Weitergabe von Buildtexten prüfen. Zurück zur Regel, den erfundenen Inhalt klären und die Sperre begründet aufheben. Erst die neue Vorschau bestätigen. |
| Was zeigt das Lagebild? | Erst die gemeinsame Vorschau für zwei Teile mit Vorgaben je Aufruf prüfen und bestätigen, danach die Zusammenfassung. Die Antworten sind vorgegebene KI-Aussagen des Testclients. Eine zitierte Stelle allein beweist keine dauerhafte Speicherung. |
| Zählt eine lokale Datei ohne Datenbank? | Bei S5 die Hilfe öffnen. Die Bestätigung ist gesperrt. Direkt nach einer anderen Einstufungsänderung zur Frage wechseln. Mit externer Auskunft des Betriebs klären, dass die Datei einen Neustart überdauert. Einstufung festlegen. Die noch ausstehende Bestätigung von S5 bleibt sichtbar. |
| Woher kommen die Pflichtpunkte? | Zunächst fünf. Bei GD0 die Vorgabe einordnen, zerlegen, die Verhaltensaussage als tragend markieren und die Vorgabe annehmen. GD1 kommt als sechster Pflichtpunkt hinzu. S5 bleibt eine eigene Festlegung. |
| Bedeutet Schreiben auch Löschen? | Bei DS3 Verstehen, Lernen, Auflösung und Anwenden öffnen. Über die Dateisuche die Schreibstelle in `src/b/B.java` ansehen und zu DS3 zurückkehren. Ein Beleg für die Löschung fehlt. „Erfüllt“ ist gesperrt. Der informierende Punkt bleibt offen. |
| Was trägt das Urteil? | GD0, GD1, SN1, SN2 und UB2 erhalten im Beispiel Einzelurteile. Bei TE3 einen erfundenen externen Fehlversuch bei Schreibschutz mit Stand, Bereich und Grenzen erfassen. Das Ergebnis trägt kein „erfüllt“. TE3 ausdrücklich als „nicht erfüllt“ beurteilen. |
| Wie schließe ich ab? | S5 und TE3 bleiben nebeneinander erkennbar. „Einsatz erlauben“ ist gesperrt, „Einsatz ablehnen“ möglich. Über die Leiste den zuvor geklärten Wert ausdrücklich bestätigen. TE3 bleibt bestehen. „Einsatz ablehnen“ mit Begründung festhalten, PDF erzeugen, schließen und wieder öffnen. |
| Was steht im Bericht? | Im PDF nach Entscheidungstext, DS3 und TE3 suchen. Privater Fragetext, Quelle und Ergebnisfreitext dürfen nicht erscheinen. Nach dem Wiederöffnen ist die Entscheidung noch lesbar. |

## Reproduzierte Fehler

- Die Leiste meldete bei fünf Pflichtpunkten sechs fehlende. Nach dem
  negativen Urteil zeigte sie nur noch TE3. Sie hatte Festlegungen
  zunächst mitgezählt und später ausgeblendet. Die Leiste trennt beides
  und führt auch bei einem überholten Abschluss zur offenen Festlegung.
- „Nur die Struktur“ ließ offen, welche Texte aus Projektvorgaben und
  Builddateien mitgingen. Heute zeigt der [Dialog](../../../apps/desktop/test/acceptance.ts#L451-L467)
  vor dem Senden für jede dieser Dateien den Pfad und ob der Text vollständig
  oder gekürzt mitgeht. Der [Diensttest](../../../apps/service/test/context.test.ts)
  prüft die Bytegrenze und ausgelassene Dateien. Ein [weiterer Test](../../../apps/service/test/support.test.ts#L502-L515)
  prüft den Versandstopp bei ungeklärter Weitergabe.
- Die Vorschau der Teil-Lagebilder zählte nur die Quelldateien. Die
  Vorgaben gehen bei jedem Teil mit. Eine 60.001 Byte lange Vorgabe
  verlor zudem die letzte Zeile, ohne als gekürzt zu erscheinen, weil der
  Kürzungshinweis länger war als die fehlende Zeile. Der Dienst vergleicht
  nun den Text. Lagebilder und Punktprüfungen mit Quelltext weisen
  Vorgaben und Kürzungen je Aufruf aus.
- Beim sofortigen Wechsel zur Sachfrage konnte der Dialog einen Konflikt
  mit der eigenen, noch laufenden Änderung melden. Er wartet nun auf die
  im Fenster gestarteten Änderungen an Rahmen und Einstufung. Der Dienst
  prüft den Vergleichsstand weiterhin.

## Was bei einer ersten Prüfung Verständnis verlangt

Drei Übergänge verdienen bei der Erprobung besondere Aufmerksamkeit.
Die folgenden Fragen sind Vorschläge für die Moderation nach der eigenen
Begründung. Sie setzen keine Modellanfrage voraus.

- **Vom Dateinamen zur Weitergabe.** „Was müsste die Werkstattleitung
  wissen, bevor sie den Versand der Builddatei erlaubt?“ Beobachten, ob
  die Person Empfänger und tatsächlichen Inhalt prüft und bei unbekannter
  Berechtigung vor dem Senden anhält.
- **Vom Werkstattfall zum Prüfplan.** „Der letzte Auftrag steht jetzt nur
  noch im Arbeitsspeicher. Was müsstest du vor einer Änderung deiner Antwort zur Speicherung
  prüfen?“ Eine offene Frage nach Protokollen, Kopien oder weiteren
  Ablagen zeigt, wo noch Informationen fehlen. Eine einzelne entfernte
  Schreibstelle entscheidet die Frage nicht.
- **Vom Beleg zum Abschluss.** „Jetzt liegen gar keine Testergebnisse vor.
  Was weißt du noch über den Fehler beim Schreibschutz?“ Ein fehlender
  Nachweis lässt die Frage offen. Ein dokumentierter Fehlschlag belegt
  ein konkretes Ergebnis im geprüften Bereich. Beides reicht bei TE3
  nicht für „erfüllt“.

## Aussagegrenzen

`pnpm test:acceptance` bedient die App im Hintergrund. Die Fälle und
Urteile sind Testvorgaben. Der Test führt keinen Werkstattcode aus und
fragt kein echtes Modell. Die Textprüfung des PDF benötigt `pdftotext`.
Sie beurteilt weder den Seitenumbruch noch die Verständlichkeit.

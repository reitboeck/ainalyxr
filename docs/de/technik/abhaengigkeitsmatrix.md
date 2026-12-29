# Wann gilt ein Prüfergebnis noch?

[English](../../en/engineering/dependency-matrix.md) | [Deutsch](abhaengigkeitsmatrix.md)

Diese Prüfung beschreibt den Stand des Codes und die unten verlinkten Tests. Verbindlich bleiben
[Entscheidungsprotokoll](entscheidungen.md) und [Katalogregeln](katalog.md). Die ergänzenden Regeln stehen in den Entscheidungen 92 und 93.

## Änderungen und Folgen

**V** bedeutet veraltet, sichtbar und bei Urteilen ohne Gewicht für die Freigabe. **N** bedeutet aus
dem jetzigen Stand neu berechnet. **B** verlangt eine Bestätigung durch den Prüfer. **H** bezeichnet
einen früheren Stand. **–** bedeutet keine unmittelbare Wirkung. Ein Schrägstrich unterscheidet
Fälle, die letzte Spalte nennt die Bedingung. Die Prüfung erfolgt beim erneuten Einlesen oder bei
einer Änderung in der App. Keine Zelle löst einen Modellaufruf aus.

| Änderung | Fakten | Einstufung | Antwort zum Punkt | Urteil zum Punkt | Abschluss | Bedingung oder Ausnahme |
| --- | --- | --- | --- | --- | --- | --- |
| Datei geändert, gelöscht oder umbenannt | N | B/– | V | V | V | Gesendete bzw. tragende Datei. Umbenennung gilt als Wegfall und Zugang. Im Umfang zählt jede Datei für den Abschluss. |
| Datei neu im Umfang oder herausgenommen | N | B/– | V/H | V/– | V | Gesamtantwort braucht dieselbe Auswahl. Bei Gruppen gilt der Satz der Quelldateien. Urteil nur bei geänderter Grundlage. |
| Weitere Datei enthält jetzt einen Netzaufruf | N | – | V/– | V | V | S3 kann „ja“ bleiben. Betroffen sind z. B. CX2 und UB2, eine unbeteiligte Gruppe bleibt aktuell. |
| Nur Auswahl der Vorgabe bei GD0 geändert | N | B/– | V/– | V/– | V/– | Sobald alle entschieden sind, gilt die Auswahl auch bei expliziter Endung .md. Das Lagebild bleibt erhalten. UB1–3 weisen auf abweichende Vorgaben hin. |
| Neue offene Markdown-Datei im Projektstamm | N | B/– | V/– | V/– | V/– | Die Annahme veraltet. GD0 „erfüllt“ zählt erst nach erneuter Annahme und neuem Urteil. Aussagen und frühere Urteile bleiben erhalten (100). |
| Annahme der Vorgabe zurückgenommen | N | – | H/V | H/V | V | GD-Punkte werden frühere Punkte. GD0 „erfüllt“ hängt an der konkreten Annahme. UB und DO vergleichen mit den tatsächlich mitgegebenen Anforderungen. |
| Gleiche GD-Kennung, andere Frage nach erneuter Annahme | N | – | V | V | V | Das Geschwisterurteil bleibt gültig. Eine bloße Frageänderung ändert den Wortlaut der Anforderung für UB und DO nicht. |
| Dokumentation geändert oder abgewählt | N | – | V | V | V/– | DO1 und DO2 haben eine eigene Auswahl. Auch außerhalb des Codeumfangs veraltet der Abschluss, wenn die Freigaberegel kippt. |
| Testordner ausgeschlossen | N | B/– | V/H | V/– | V | TE1, TE2, TE4, TE5 und TE6 berücksichtigen die Auswertung im Umfang. TE3 kennt die Testdateien am Pfad. |
| Paketdatei wechselt von gelesen zu ausgelassen | N | B/– | V/– | V | V/– | SC und betroffene Paketregeln unterscheiden die Leselücke auch bei gleichem Hash. |
| Schutzbedarf, Bedrohungsannahme oder Einstufung neu festgelegt | N | B | H/– | H/V/– | V | Pflicht und Geltung werden neu bestimmt. Schutzbedarf gehört auch zur Vorgabenannahme. Frühere Punkte zählen nicht. |
| Zielkatalog, Bild oder Standort geändert | N | B | V/H/– | V/H/– | V | S13 bindet die Katalogdatei und bei einem Bild die Position. Nur geänderte EN-/SN-Punkte und betroffene Vergleiche wie das TE4-Ziel werden neu geprüft (92). |
| Neues Lagebild bei gleichen Dateien | N | B/– | – | – | V/– | Aussagen etwa zu Funktionen in DO werden neu angezeigt. Eine abweichende KI-Aussage allein erzwingt derzeit keine neue Punktprüfung. Eine neue Festlegung ändert den Abschluss. |
| Folgeprüfung beginnt | – | – | – | – | H | Der Bezug ist fest. Weiter gültige Antworten sind keine neue Prüfung. Die frühere Entscheidung bleibt beim früheren Stand (94, 96). |
| Behebung bestätigt | – | – | – | N/B | – | Nur der betroffene Befund entsperrt. Für „erfüllt“ ist ein neues Einzelurteil erforderlich. |
| Beleg oder Zuordnung der Behebung entfällt | – | – | – | N | V | Das frühere „stimmt“ wirkt erneut. |
| Neue KI-Antwort | – | – | H | – | V/– | Eine spätere KI-Abweichung wird hervorgehoben. Urteil und beurteilte Befunde bleiben (92). Eine geänderte Befundliste kann den Abschluss veralten lassen. |
| Befund bestätigt oder Urteil neu gesetzt | – | – | – | N | V | „Stimmt“ ohne gültige Behebung verhindert „erfüllt“. Begründetes Restrisiko und „nicht anwendbar“ bleiben eigene Urteile. |
| Private Überlegungen oder Vorschau | – | – | – | – | – | Entwürfe bleiben im Fenster. Ein Konflikt verlangt erneute Prüfung vor der Übernahme (116). |
| Gespeicherter Urteilsgrund geändert | – | – | – | N/– | V | Ein Punkt wird erneut beurteilt. Bei unverändertem Befundurteil bleibt dessen Wirkung auf den Punkt gleich. Beide Änderungen erfordern einen neuen Abschluss (116). |
| Externer Nachweis geändert oder entfernt | – | – | – | V | V | Nur das zugehörige Urteil veraltet. Der Abschluss veraltet auch bei einem informierenden Punkt. Erster Eintrag und unveränderter Text haben keine Wirkung (92). |
| Modell oder feste Promptfassung gewechselt | – | – | H/– | – | – | Gruppenschnitt kann wechseln. Bericht zeigt die Promptfassung. Fortsetzen eines Laufs hat eigene Bedingungen. |

**Einstufung.** Nur eine geänderte Grundlage einer bestätigten Zeile öffnet diese wieder. Ohne
gültige Festlegung pausiert die Punktprüfung. Eine neue Festlegung ersetzt die frühere Grundlage
des Abschlusses. Die Freigaberegel wird aus den geltenden Pflichtpunkten neu berechnet.
Eine Entscheidung „darf“ trifft ausschließlich der Prüfer.

## Was wird womit verglichen?

| Ergebnis oder Speicherort | Vergleich, Verhalten und maßgebliche Entscheidungen |
| --- | --- |
| `project.json` | Projektpfad und gültige Felder sind Voraussetzung für das Öffnen. Umfang, Bedrohungsannahme, Zielumgebung und Modellwahl haben getrennte Vergleichswerte. Ein Konflikt sperrt das betroffene Feld. Die Sprache wird unmittelbar vor der ersten Promptübergabe festgelegt. Sprachkonflikt oder Speicherfehler stoppen den Versand (47, 104, 105). |
| `opened.json`, `besuch.json` | Öffnungsdatum der Projektliste und letzter erfolgreich gespeicherter Dateistand können bei Schreibfehlern auseinanderfallen. Der Vergleich nennt seinen eigenen Zeitpunkt. Prüfstände behalten ihre eigenen Hashes (81, 104). |
| Umfang und Werkzeugauswahl | Ausgeschlossene Analysewerkzeuge fehlen in den Dateilisten, Textauszügen und Importzahlen der Sichtung. Der Werkzeughinweis zählt zur Vergleichsgrundlage. Ein Bereich im Plan kann den Ausschluss nicht aufheben (29, 54, 93). |
| Umfang während der Sichtung | Änderungen am Umfang erhalten eine eigene Kennung. Ändert sie sich während der Anfrage, bleibt die manuelle Auswahl erhalten. Die Namen ausgelassener Builddateien gehen in den Vergleich ein. Bewusste Ausschlüsse durch GD0 und Werkzeuge stehen getrennt von behebbaren Lücken (101). |
| Sichtung in `plan.json` | Hash der gesendeten Struktur, Verbindungen, Werkzeug- und Vorgabenhinweise sowie der gesendeten Textauszüge. Vergleich der Auszüge im Bericht. Geändert oder ungeprüft erfordert ausdrückliche Bestätigung vor erneuter Übernahme. Teile und Lücken richten sich weiter nach dem aktuellen Umfang (54, 93). |
| `parts/`, `overview.json`, `zusammenfassung/` | Teil braucht dieselben Codepfade, unveränderte gesendete Dateien und vollständige Antworten. Nur aktuelle Teile erlauben eine Synthese. Im Lagebild stehen geänderte Dateien und neu aufgenommene, unbeschriebene Dateien getrennt. Zwischenstufen dienen keiner neuen Synthese als Eingabe (16, 62, 86). |
| `files/`, `notes.json` | Der Kommentar bindet Dateihash und mitgesendete Aussagen, Importe und Wirkungen. Geänderte oder unbelegte Grundlagen sperren Anzeige im Code, Rückfragen und Übernahme neuer Hinweise (93). Datei- und Zeilennotizen bleiben ihrem Anker zugeordnet. Notizen zu Projekt, Lagebild, Einstufung und Prüfpunkten sind Aussagen des Prüfers. Ändern und Löschen prüfen die einzelne Notiz. Notizen gehen an kein Modell (34, 104). |
| `classification.json` und `kataloge/` | Grundlage je Vorschlag und Bestätigung, bei S13 auch Katalogkennung, Hash und ggf. Position. Neue Festlegung bei veraltetem Lagebild gesperrt. Kataloge dürfen den Prüfplan nur verschärfen (24, 26–28). |
| GD0 während der Bearbeitung | Eine einzelne Dateientscheidung hängt von der Datei, ihrer Einordnung und der bisherigen Entscheidung ab. Die Zerlegung bindet die mitgesendeten Dateien und deren bisherige Aussagen. Eine neue Einordnung ersetzt nur die in der Vorschau bekannte Einordnung. |
| `vorgabe.json` | Einordnung und Zerlegung referenzieren die gesendeten Dateien. Die Annahme hält Dateien, Hashes, Aussagekennungen und Schutzbedarf fest. Bei veralteter Annahme bleiben frühere Aussagen sichtbar. Bis zur vollständigen Einordnung gilt die Namensregel (69, 83, 86). |
| [Gegenprüfung](gegenpruefung.md) im Verlauf | Befund-ID, Prüfpunkt, Maßstab, gesendete Dateien mit Hashes, Kürzungen und ausgelassene Gruppen. Wechsel des Durchgangs während des Aufrufs oder eine inzwischen angenommene Gegenprüfung desselben Befunds führt nur zu einem Verlaufseintrag. Keine Wirkung auf Punktantwort, Urteil oder Abschluss (98). |
| `review.json` · Antworten | Je Punkt gesendete Dateien, Zeitpunkt, ggf. Gruppe und veränderlicher Prüfmaßstab beim Stellen der Frage. Gesamt- und Gruppenantworten bleiben unterscheidbar. Die zuletzt gefragte Art gilt. DO erhält Dokumentation und angenommene Verhaltensanforderungen (84, 86, 88, 90). |
| `review.json` · Urteile | Vorgabe, vollständige Dateimenge der Fakten vor der Anzeigegrenze und Dateien der beim Urteil maßgeblichen Antworten. MI2 berücksichtigt den gesamten Importgraphen. Bei veränderlichen Fragen und Regeln wird zusätzlich der Maßstab verglichen (36, 87). |
| `review.json` · Befunde | Die ursprünglichen Dateihashes der Fundstellen bleiben bei beurteilten Befunden auch nach einer neuen Antwort erhalten. Übernommene Hinweise behalten den Kommentarursprung. Fehlender Beleg sperrt die Rückfrage. Ein zutreffendes Zitat bestätigt nur den Wortlaut (36, 77, 91). |
| `review.json` · Abschluss | Umfang und Hashes, Einstufung samt Antworten, Zielkatalog, Annahme, Pflichtkennungen, Punkt- und Befundurteile sowie Ergebnis der Regel. Bei einem Wechsel des Regelergebnisses wird auch die alte Ablehnung als veraltet ausgewiesen (36). |
| `historie/objekte/` · Prüfstände und Verlauf | Feste Revision mit Dateihashes, Auswahl, Maßstab, Geltungsgründen, Lücken und laufenden Aufrufen. Ersetzte und zurückgenommene Beobachtungen bleiben im Verlauf. Spätere Ergebnisse ändern keinen früheren Stand (94, 95). |
| Folgeprüfung | Durchgangskennung, Bezugsstand, Aufträge und Dateien je Gruppe. Manuelle Nachprüfung mit Bereich und Grenzen. Zuordnung über Beobachtungs-ID und Maßstab. Behebung mit Revisionsnummer, tragenden Dateien und geprüfter Stelle, Entfernung samt Aufrufern oder externer Belegversion (94, 96). |
| Ergebnis der Folgeprüfung | Laufend aus den aktuellen Grundlagen. Bei Abschluss mit Durchgang, Revision, Befunden, Zuordnungen, Belegversionen, Gruppen und Lücken festgehalten. Spätere Änderungen betreffen den Arbeitsstand. Fehlende frühere Auswertungen bleiben unbekannt (97). |
| Prüfstandsvergleich | Zwei Stände desselben Projekts oder ein Stand und die eingelesenen Dateien. Je Seite gilt die dort ermittelte Gültigkeit. Ein Hash an einem anderen Pfad ist nur ein Hinweis. Zeilenansicht nur für zwei belegte Texte (94). |
| `widersprueche.json`, `fixes.json` | Markierungen brauchen das Lagebild und alle Dateibelege. Arbeitsanweisungen gelten für das Lagebild, die gesendeten Dateien und den GD0-Auswahlhinweis. Eine wirksame Markierung sperrt das Kopieren nur beim betreffenden Widerspruch (45, 85, 99). |
| `rueckfragen.json` | Anker, gesendete Dateihashes, bei Kommentaren auch die konkrete Kommentarfassung. Ein neuer Kommentar verschiebt die frühere Rückfrage in die Historie (91). |
| Übersicht und Bericht | Lagebild, Einstufung, Katalog, GD0, Einteilung und Prüfverlauf werden gemeinsam geprüft. Im Bericht zählen zusätzlich Markierungen und Korrekturanweisungen. Bei Änderung einmal neu lesen, danach bei erneutem Konflikt abbrechen (103). |
| Abgabe eines Urteils | Wirksame Auswahl, übernommene Vorgaben, Einstufung, Maßstab und Prüfverlauf zählen. Änderungen an unabhängigen GD0-Entwürfen lassen das Urteil zu (103). |
| Vorschau und Versand | Projekt, Ziel, Eingaben und Modellwahl gehören zur Bestätigung. Ein geänderter Auftrag wird vor der Übergabe abgewiesen. Die Freigabe möglicher Geheimnisse umfasst den konkreten Aufruf und die angezeigten Treffer (20, 56, 64, 102). |
| `laeufe.json`, `verbrauch.json`, `quota.json` | Fortsetzung prüft Stand, Dateihashes, Umfang, Modell, Prompt, Ziele und Vergleichswert des Materials. Ältere Läufe ohne Nachweis bleiben sichtbar. Verbrauch ist Historie, Quote eine Momentaufnahme. Beides liefert kein Urteil (19, 59, 89, 90, 102). |
| `verworfen/`, Prüfbogen, Bericht, ZIP | Verworfene Antworten bleiben unverändert und werden nicht weiterverwendet. Prüfbogen und Bericht entstehen aus dem aktuellen Prüfstand. Gespeicherte Gruppenaufrufe bleiben einzeln nachvollziehbar. ZIP exportiert den Datenstand (33, 36, 57, 90). |

**Alte Daten.** Fehlt der Vergleichswert eines heute veränderlichen Maßstabs, gilt er als
unbelegt. Ein älterer Befund kann die Hashes seiner exakt zugeordneten Antwort übernehmen.
Fehlt sie und ist eine Fundstelle nicht belegbar, bleibt die Warnung bestehen. Kein Ergebnis
wird rückwirkend an heutige Dateien gebunden. Ohne frühere vollständige Faktenliste lässt
sich ein damals ausgelassener, inzwischen entfallener Pfad nicht sicher rekonstruieren.

## Reproduktion und Gegenproben

Die folgenden Tests verwenden erfundene Daten. Diensttests mit KI-Antworten nutzen den
Testclient. `pnpm build` und `pnpm test` im Repository prüfen ainalyxr selbst.

| Test | Vor der Korrektur beobachtet | Was der Test absichert |
| --- | --- | --- |
| [Vorgaben](../../../apps/service/test/statements.test.ts) | GD-Frage unter gleicher ID blieb gültig, abgewählte Markdown-Datei ging als Code mit. | Neuer Maßstab, unveränderte Nachbarfrage, gemischter Aufruf, Dateiansicht und Dokumentationsausnahme. Zusätzliche Gegenprobe für UB und DO bei Rücknahme. |
| [Katalog](../../../apps/service/test/classification.test.ts) | Nach Neubestätigung zählten EN1 und TE4 trotz neuer Regel und höherem Ziel. | Gleiche Kennung genügt weder bei Regelwechsel noch bei neuem Abdeckungsziel. EN2 bleibt unverändert. |
| [Prüfung](../../../apps/service/test/review.test.ts) | Neue Netzstelle, vierte Dokumentationsdatei, neue Quelldatei, Test- und Paketauswahl oder gekippte Freigaberegel blieben unberücksichtigt. | Betroffene Urteile, Gesamtantwort und Abschluss veralten. MI1 und TE3 dienen als Gegenproben. |
| [Einzelantwort](../../../packages/core/test/review.test.ts) und [Gruppen](../../../packages/core/test/groups.test.ts) | Nach Ersatz einer Antwort fehlte der ursprüngliche Dateistand eines beurteilten Befunds. | Frühere Befunde werden gegen ihre ursprünglichen Belege geprüft. Altdaten mit und ohne zugehörige Antwort sind getrennt getestet. |
| [Bericht](../../../apps/service/test/report.test.ts) und [Gruppenwechsel](../../../apps/service/test/check-groups.test.ts) | Geänderte mitgesendete Vorgabe erlaubte Synthese. Gespeicherte frühere Aufrufe fehlten. | Keine Synthese aus veralteten Teilen. Wechsel in beide Richtungen mit getrennten Aufrufen. |
| [Prüfpunkte](../../../packages/core/test/review.test.ts), [Einordnung und Zerlegung](../../../packages/core/test/statements.test.ts), [Anweisungen](../../../packages/core/test/fixes.test.ts), [Rückfragen](../../../packages/core/test/followups.test.ts) | Fehlerhafte Pflichtlisten wurden als leer gewertet oder gekürzt. | Eine fehlende oder fehlerhafte Liste verwirft die ganze Antwort. Leere Listen sind zulässig, soweit das jeweilige Format sie erlaubt. |
| [Belege und spätere Antworten](../../../apps/service/test/review.test.ts), [Prüfbogen](../../../apps/ui/test/review.test.ts) | Ein geänderter Beleg hatte keine Auswirkung. Eine neue KI-Abweichung war am Urteil nicht erkennbar. | Getrennte Wirkung auf Urteil und Abschluss, auch nach erneutem Öffnen. Der Hinweis bleibt von den Urteilen getrennt. |
| [Wege](../../../packages/core/test/picture.test.ts) und [Paketlisten](../../../apps/service/test/classification.test.ts) | Eine andere Reihenfolge oder die Änderung der Gegenrichtung entwertete unbeteiligte Urteile. | Nur die betroffene Richtung und fachlich geänderte Regeln zählen. S13 verlangt weiterhin Bestätigung. |
| [Rückfragen](../../../apps/service/test/followups.test.ts), [Hinweisposition](../../../packages/core/test/followups.test.ts), [beide Zugänge](../../../apps/service/test/review-hosts.ts) | Ein fehlerhafter Hinweis verschob die Zuordnung. Gleichzeitige Fragen an derselben Stelle konnten zusammenfallen. Der Verlauf konnte sich nach der Vorschau ändern. | Ursprünglicher Index, Reservierung der Stelle vor dem Lesen, Abgleich mit der bestätigten Vorschau und gemeinsames Anfügen unter Schreibsperre. |
| [Dateikommentare und Sichtung](../../../apps/service/test/context.test.ts), [Übernahme](../../../apps/service/test/review.test.ts) | Ein neuer Import oder eine geänderte Aussage entwertete den Kommentar nicht. Ein alter Plan ließ sich ungeprüft anwenden. | Änderungen und Gegenproben, frühere Daten, Import, laufender Aufruf, gekürzte Texte und Bestätigung für den angezeigten Stand. |
| [Desktop-Abnahme](../../../apps/desktop/test/acceptance.ts) | Die bisherigen Tests erreichten die laufende Oberfläche und den PDF-Druck nicht. | [Ablauf und Grenzen](tests.md#desktop-abnahme) für beide Sprachen. |

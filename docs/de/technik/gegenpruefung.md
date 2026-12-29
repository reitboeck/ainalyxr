# Gegenprüfung und Abnahme

[English](../../en/engineering/countercheck.md) | [Deutsch](gegenpruefung.md)

Stand 25.12.2026. [Entscheidung 98](entscheidungen.md#98-form-der-befunde-und-gegenprüfung)
konkretisiert zwei Aufträge aus 72. [Im Handbuch](../handbuch.md#einen-befund-gegenprüfen-lassen)
steht die Bedienung. Die Einteilung der Fragerunden bleibt wie in 84. Wie sich „eine
Art von Mangel je Aufruf“ auf diese Runden und den Verbrauch auswirken soll, ist offen.

## Ein Befund, vier getrennte Angaben

| Frage | Quelle | Grenze |
| --- | --- | --- |
| Wie endete der Aufruf? | Auftrag und Revision im Verlauf | Abbruch, Fehler oder eine verspätete Antwort zählen nie als erfolglose Suche nach Gegenbelegen. |
| Was lässt sich belegen? | Fundstelle im gesendeten Text | Ein passendes Zitat belegt den Wortlaut. Ob es der Aussage widerspricht, beurteilt der Prüfer. |
| Was wurde bearbeitet? | Zuordnung, Nachprüfung und Behebung | Eine Gegenprüfung erfüllt keine manuelle Nachprüfung und hebt keine Sperre auf. |
| Wer hat entschieden? | Urteil je Beobachtung, mit Begründung bei „stimmt nicht“ und „unerheblich“ | Das Punkturteil und der Abschluss haben ihre eigenen Regeln. |

Die fünf neuen Felder gehören zur ursprünglichen KI-Aussage. Eine spätere Antwort
ergänzt sie nicht. Jeder Versuch der Gegenprüfung erhält eine eigene Revision. Bei
einem Fehler bleibt die verworfene Antwort außerhalb des Verlaufs. Die App zeigt die
Versuche am Befund und im Verlauf. Im Ergebnis eines Durchgangs steht der letzte
Versuch, der rechtzeitig für diesen Durchgang vorlag. Verspätete Antworten bleiben
im Verlauf. Das ZIP enthält die zugehörigen Verlaufsobjekte.

## Auswahl und Gültigkeit

- `POST /api/challenge/ask` ermittelt die Auswahl über Befund-ID und Prüfpunkt. Die
  App erhält Dateiliste, Kürzungen, Auslassungen, Schätzung und den Schlüssel zur
  Bestätigung. Sie kann weder Dateien noch Prompt oder Prüfergebnis vorgeben.
- Bei einer Gesamtfrage gehen Code und Vorgaben im aktuellen Umfang mit. Bei Gruppen
  zählt die anhand der ursprünglichen Antwort nachgewiesene Dateimenge. Die übrigen
  Pfade stehen dabei. DO1 und DO2 erhalten die ausgewählte Dokumentation und
  angenommene Verhaltensanforderungen, UB1 bis UB3 die angenommenen Anforderungen.
  Urteile, externe Belege, Notizen und frühere Diskussionen bleiben ausgeschlossen.
- Erst nach Bestätigung prüft `POST /api/challenge` Projekt, Revision, Grundlage,
  Dateistand und Material erneut. Die üblichen Grenzen und die Prüfung auf mögliche
  Geheimnisse gelten auch hier. Die Antwort wird gegen den tatsächlich gesendeten Text
  geprüft. Nur `widerspruch`, `kein_gegenbeleg` und `unklar` sind zulässig.
- Beim Speichern vergleicht der Dienst die Grundlage erneut und prüft den Verlauf
  seit dem Start. Auch wenn dazwischen eine ganze Folgeprüfung begonnen und geendet
  hat, bleibt das Ergebnis historisch. Eine spätere Änderung von Maßstab, Umfang
  oder gesendeten Dateien macht den Versuch für die aktuelle Arbeit unbrauchbar.

**Noch zu bestätigen.** Derzeit sperren ein geänderter Maßstab, eine nicht mehr
nachweisbare Gruppe oder veraltete Fundstellen die Gegenprüfung. Bei übernommenen
Hinweisen wird nur die aktuelle Herkunftsdatei verwendet. Nur `ok` und `ok_multiline`
zählen als Zitat an der Fundstelle. Wie bei anderen Zitaten gleicht der Vergleich
Leerraum an. Treffer an anderen Zeilen bleiben mit Warnung sichtbar.

## Abnahme der fünf Stufen

Die folgenden Prüfungen verwenden erfundene Daten und bei Bedarf den Testclient.
Nach `pnpm build` lassen sich die Zusatzprüfungen einzeln ausführen.

| Prüfung | Beobachtung |
| --- | --- |
| [Versionswechsel](../../../apps/service/test/upgrade.ts) | Ein separat gebauter Dienst von `1c43114` erzeugt den Altbestand. Öffnen ändert die Datei nicht. Der erste Schreibvorgang sichert die ältere Grundlage. Befund-ID, Urteil und Entscheidung bleiben lesbar. Ein bereits geöffneter und ein neu gestarteter alter Leser verweigern das Schreiben. |
| [A bis D](../../../apps/service/test/review.test.ts) | A hält den Befund fest, B die Behebung, C den bestätigten Rückfall, D die geänderte Vorgabe und erneute Behebung. Frühere Ergebnisse bleiben nach erneutem Öffnen unverändert. |
| [Zwei Prozesse](../../../apps/service/test/review-hosts.ts) | Desktop-Anwendungslogik und eigener Webdienst auf `127.0.0.1` schreiben auf dieselbe Revision. Ein Schreibvorgang gelingt. Nach Aktualisierung kann die zweite Seite ihren Stand sichern. Beide lesen dasselbe Ergebnis. |
| [Großer Verlauf](../../../apps/service/test/review-volume.ts) | 16 Stände mit 3.000 bestehenden Befunden. Alle bleiben im Durchgang und im Bericht enthalten. Drei Berechnungen der Übersicht dauerten vor der Umstellung 151, 148 und 152 ms, im letzten Lauf 67, 68 und 62 ms bei 358 MiB Spitzenspeicher des Prozesses. |
| [Desktop](../../../apps/desktop/test/acceptance.ts) | `pnpm test:acceptance` prüft Deutsch und Englisch mit Electron und ausgelesenem PDF. Dazu gehören die separate Bestätigung, die Begründungspflicht, geänderte Katalogregeln und Vorgaben, die Auswahl früherer Abschlüsse und der Zeilenvergleich. |

`node apps/service/test/upgrade.ts /pfad/zum/gebauten/altstand` erwartet das
Stammverzeichnis einer getrennt gebauten älteren Version von ainalyxr mit deren
Testclient. Für die weiteren Läufe genügen `node apps/service/test/review-hosts.ts`
und `node apps/service/test/review-volume.ts`.

Die Messwerte betreffen die Berechnung im Dienst auf einer Maschine. Sie liefern
keine Zeitgarantie für Anzeige, PDF oder viele neue Zuordnungen an einem einzigen
Prüfpunkt. Der Zweiprozess-Test nutzt die Desktop-Schnittstelle direkt. Ein
gleichzeitiger manueller Test mit zwei Fenstern, der Wechsel installierter
App-Pakete und die fachliche Qualität echter Modellantworten bleiben ungeprüft.

## Architekturbeurteilung

Die gemeinsame Auswertung im Kern hält die Sicht auf den laufenden Durchgang und
den gespeicherten Abschluss auseinander. Das Journal liefert die zeitliche Reihenfolge
auch bei identischem Dateistand. Der Abnahmetest für einen vollständig dazwischen
liegenden Durchgang hat gezeigt, warum ein Vergleich von zwei Durchgangs-IDs allein
hier nicht reicht. Ein weiterer Test hält frühere bestätigte Befunde im Prüfbogen
sichtbar, solange sie den Punkt sperren.

Der Kern ordnet mögliche Zuordnungen nach Prüfpunkt und prüft offene Referenzen
über eine Menge. Lange Befundlisten zeigen zunächst 40 Einträge. Weitere lassen
sich einblenden. Der Druck enthält alle Ergebnisse. Viele neue Treffer am selben
Punkt können weiter viele Kandidaten erzeugen.

**Umgesetzt.** Die [Aufteilung im Dienst](architektur.md#appsservice) trennt
Dateizugriff, Vorbereitung und Abschlussprüfung. `project.ts` koordiniert die
Aufrufe und behält die Prüfung der Freigaben. Die öffentlichen Schnittstellen der
beiden Hosts und das Format der gespeicherten Prüfungen bleiben erhalten.

Bericht, Auftragssteuerung, Verbrauch und Fortsetzen liegen in eigenen Modulen.
Die [Tests für parallele Aufträge und Berichte](tests.md#aufträge-und-berichte)
prüfen auch Änderungen aus einem zweiten Fenster.

App und Dienst verwenden [gemeinsame Schnittstellentypen](architektur.md#gemeinsame-schnittstellentypen)
für den Verlauf und die Aufträge. [Der Typvergleich](tests.md#schnittstellen) gehört zu `pnpm test`.

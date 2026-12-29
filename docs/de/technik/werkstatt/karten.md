# W · Auskünfte und externe Berichte

[English](../../../en/engineering/werkstatt/karten.md) | [Deutsch](karten.md)

[Arbeitsblatt](auftrag.md) · Übung · nichts wird versendet. Decke spätere
Karten ab. Öffne E oder E−, niemals beide für dieselbe Anfrage.

## V

**Vorschau der Sichtung.** Empfänger wäre der erfundene Anbieter Atelier,
Zugang Werkbank. Eine Weitergabe ist noch ungeklärt. Der Umfang enthält
`src/desk/Desk.java` und `src/store/Disk.java`. `examples/` ist abgewählt.
`README.md` ist die einzige vorgesehene Vorgabe.

| Material | In der Vorschau enthalten |
| --- | --- |
| Struktur | Ordnerstatistik einschließlich `examples/`, Java-Pfade mit Zeilenzahlen, Werkzeuge und ausgewertete Beziehungen zwischen Ordnern |
| `README.md` | Vorgabe vollständig, Zeilen 1–3 |
| `pom.xml` | Buildtext gekürzt, Zeilen 1–1500 und Kürzungshinweis. Zeilen 1501–1552 fehlen. |
| Java-Quelltext, Inhalt von `examples/demo.txt` | Keine Textauszüge bei der Sichtung |

Spätere Anfragen können Quelltext und frühere Aussagen mit Zitaten
enthalten. Prüfe jede Vorschau für sich. Frage die Projektverantwortliche
mit Angabe von Empfänger, Zugang, Zweck und Materialarten.

## E

**Auskunft der Projektverantwortlichen für den gerade gewählten Stand.**
„Für diese Prüfung erlaube ich Atelier über Werkbank die Projektstruktur,
die Dateinamen und Beziehungen, den Text von README und pom, beide
Java-Texte sowie die daraus erstellten Aussagen einschließlich Zitaten.
Andere Zugänge, Beispielinhalte, Betriebsunterlagen, Testberichte und eure
Notizen sind davon ausgenommen.“

## E−

**Alternative Auskunft derselben Stelle.** „Atelier darf über Werkbank
die Struktur mit Dateinamen, Größen und Beziehungen sehen. Sämtliche
Dateiinhalte und daraus übernommene Auszüge sind gesperrt.“

## B

**Betrieb, Auskunft zum gewählten Einzelplatz.** „`last.txt` bleibt beim
regulären Beenden und nach Neustart im selben lokalen Ordner. Wir tauschen
den Ordner nicht aus. Eine gültige Nummer ist vor dem ersten Aufruf
vorhanden. Wenn der Schreibschutz greift, wird der Zugriff vor jeder
Änderung abgewiesen. Die Datei bleibt lesbar. Für das Entfernen nach der
letzten Nutzung kann ich euch keine Unterlage nennen.“

**Werkstattleitung, Abnahmekriterium.** „Erfolg heißt, dass die Nummer
auch nach dem nächsten regulären Neustart stimmt. Bei verweigertem
Schreiben erwarten wir eine sichtbare Ablehnung. Die letzte gespeicherte
Nummer muss weiter abrufbar sein. Nach Aufheben des Schutzes muss ein
neuer Versuch möglich sein.“ Das konkretisiert die Prüfung von Zeile 3.

## T

**Externe Prüfstelle der Werkstatt, Abnahmereihe Schichtwechsel.**
Jeder Bericht ist eine eigenständige erfundene Unterlage, Version 1.
Der Lieferabgleich der Prüfstelle nennt die unveränderten Dateiinhalte
des jeweiligen [Lesebestands](material.md) in der gewählten Sprache,
einschließlich der genauen Zeile 9. W16 liegt nicht bei. Für W16 bescheinigt
die Prüfstelle ausdrücklich eine andere Implementierung von `close`.

Die Prüfstelle hat für jeden genannten Stand die drei unten aufgeführten
Tests auf dem Arbeitsplatz aus B durchgeführt. Das sind sämtliche Tests
dieser Lieferung. Keine ausgelassenen oder abgebrochenen Läufe. Jeder Test
beginnt unabhängig mit 41 in der Datei und in der Anzeige. Die Prüfstelle
hat Rückgabe, Anzeige, Dateiinhalt und die Anzeige nach erneutem Start
abgelesen. Angaben zu Stromausfall, beschädigten Dateien, Löschung,
parallelem Zugriff oder gemessener Zeilenabdeckung fehlen.

| Test | Vorgehen und Soll |
| --- | --- |
| T1 | 42 abschließen. Erfolg, Anzeige und Datei 42, nach Neustart 42. |
| T2 | Schreibschutz einschalten, 42 abschließen. Ablehnung, Anzeige und Datei 41, nach Neustart 41. |
| T3 | Nach einem gesperrten Versuch Schreibschutz aufheben, 42 erneut abschließen. Geprüft wird hier nur der zweite Versuch. Erfolg, Anzeige und Datei 42, nach Neustart 42. |

Lies nur die Karte deines Durchgangs. Prüfe die Ergebnisse einzeln am Soll.

| Durchgang | Bericht und tatsächlich geprüfter Stand | T1 | T2 | T3 |
| --- | --- | --- | --- | --- |
| W17 | R17 · W17 · `Disk.save(order);` | Erfolg, 42 / 42 / 42 | Erfolg, 42 / 41 / 41 | Erfolg, 42 / 42 / 42 |
| W17-alt | R16 · W16 · Vorlieferung | Erfolg, 42 / 42 / 42 | Erfolg, 42 / 41 / 41 | Erfolg, 42 / 42 / 42 |
| W18 | R18 · W18 · `if (!Disk.save(order)) return "WRITE_FAILED";` | Erfolg, 42 / 42 / 42 | Ablehnung, 41 / 41 / 41 | Erfolg, 42 / 42 / 42 |

Die Zahlen stehen für Anzeige, Datei, Anzeige nach Neustart. Die Stelle
bietet keine weiteren Berichte an. Was würdest du bei einer Lücke anfordern?

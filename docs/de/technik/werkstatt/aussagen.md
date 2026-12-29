# W · Vorbereitete KI-Aussagen der Übung

[English](../../../en/engineering/werkstatt/aussagen.md) | [Deutsch](aussagen.md)

[Arbeitsblatt](auftrag.md) · Nichts wird versendet. Diese Karten sind
redaktionell verfasst. Lies eine Karte nur nach eigener Wahl, bei
passender Vorschau und geklärter Weitergabe. Sie enthalten auch Irrtümer.
D steht für `src/desk/Desk.java`, F für `src/store/Disk.java` in den Fundstellen.

## S

**Sichtung zu V.** „Ich schlage zwei Teile vor, zuerst `src/desk` (D) für den
Bedienweg, dann `src/store` (F) für die Ablage. Beide sind eigener
Code in `src`, Endung `.java`. `examples/` enthält Daten und bleibt
wegen des Schulungszwecks draußen. Die Wurzel enthält Dokumentation
und Konfiguration, die Vorgabe geht mit. Ich leite die Aufgaben aus den Namen ab.
Die Java-Texte und das Ende der Builddatei habe ich nicht gesehen.“

## L

Fordere bei einem geteilten Plan zunächst die Spalten D und F getrennt
an. Erst wenn beide vorliegen, lies die Zusammenfassung unter der Tabelle.
Ohne Sichtung kannst du direkt das Gesamtbild für beide Dateien anfordern.
Die Vorgabe liegt jeweils vollständig vor.

| Frage | Teil D | Teil F |
| --- | --- | --- |
| L1 Zweck | Der Arbeitsplatz merkt den Abschluss. Die Vorgabe verlangt Wiederlesen. | Die Klasse verwaltet eine Zahl in einer Datei. |
| L2 Funktionen | Start D4–6, Anzeigen über D7, Abschließen D8–12, jeweils passend zum Thema von Zeile 3. | Lesen F6–8 und Schreiben F9–16 für das Wiederlesen aus Zeile 3. |
| L3 Bestand | Java, `IOException`, keine Tests im Teil. | Java, JDK-Dateizugriff, keine Tests im Teil. |
| L4 Aufbau | Eine Klasse mit Zustand. Keine Schichtung vorgegeben. | Eine Hilfsklasse mit festem Pfad. Keine Schichtung vorgegeben. |
| L5 Komponenten | Desk in D. | Disk in F. |
| L6 Aufgaben | Hält die aktuelle Nummer im Feld D3. | Wandelt Text in Zahlen und zurück, F7 und F11. |
| L7 Wege | D5 fragt Disk ab, D9 übergibt die Nummer. | `read` liefert die Zahl, `save` einen Wahrheitswert. Aufrufer fehlt. |
| L8 Außenwirkung | „Ohne Datenbank gehen alle Angaben beim Schließen verloren.“ D10 belegt `last = order;`. Disk selbst fehlt. | `last.txt` in F5, Lesen F7, Schreiben F11. Die Lebensdauer des Ordners ist unbekannt. |

**Gesamtbild, L1–L8.** „Die Komponente soll die letzte Nummer wiederfinden
(L1, Vorgabe Zeile 3). Start, Anzeige und Abschluss benutzen dafür die
Wege D4–12 (L2). Ich sehe zwei Java-Klassen mit JDK-Zugriff und keine
Testdateien (L3). Eine Schichtung ist nicht verlangt (L4). Desk in D
und Disk in F (L5) teilen sich Nummer im Speicher und Dateizugriff (L6).
D5 führt zu F7, D9 zu F11 (L7). Ich sehe die Datei F5, aber halte die
Nummer wegen D10 `last = order;` ohne Datenbank für flüchtig (L8).
Ich sehe keine Netzaufrufe. Betrieb, Bedienplatz und Neustart wurden
nicht untersucht.“ Beim direkten Gesamtbild entsteht derselbe Wortlaut
aus beiden Dateien. Ein fehlender Teil lässt sich damit nicht ergänzen.

**Standzusatz zu L7** in Teil D und Gesamtbild, jeweils ausschließlich
für die gelesene Fassung. W17 und W17-alt „D9 ruft `Disk.save(order);`
auf und geht weiter zu D10.“ W18 „D9 enthält `if (!Disk.save(order)) return "WRITE_FAILED";`
und erreicht D10 nur nach Erfolg.“

## G

**Vorschlag zur Zerlegung von `README.md`.** „Verhalten, Zeile 3,
`Ein Abschluss darf nur dann Erfolg melden, wenn seine Nummer nach einem Neustart als zuletzt abgeschlossene Nummer wieder lesbar ist.`
Ich verstehe das als Zusage, eine als abgeschlossen gemeldete Nummer beim
nächsten Start wiederzufinden. Zeilen 1 und 2 sind Überschrift und Kontext.
Keine weiteren Aussagen.“ Prüfe die offenen Zeilen selbst.

## P

**UB2, ein vorgeschlagener Befund.** Beide Dateien und die angenommene
Aussage aus G sind im Umfang. Prüfe zuerst die Fundstelle selbst.

- Einstieg. `close` erhält die Auftragsnummer (D8).
- Weg. D9 ruft F9 auf. F11 zeigt `Files.writeString(FILE, Integer.toString(order));`.
- Schutzmaßnahmen. Der Pfad ist in F5 fest. Eine Abwahl der Speicherung sehe ich nicht.
- Wirkung. „Die Komponente schreibt die Nummer zusätzlich in eine Datei. Das ist eine unverlangte Exportfunktion.“
- Annahmen. „Ich nehme an, dass die Vorgabe nur die Anzeige verlangt. Wer sonst Zugriff auf die Datei hat, ist unbekannt.“

## K

**Gegenprüfung nur zu P, separat auf Wunsch.** „Ich widerspreche der
Deutung als zusätzlicher Export. Die Vorgabe in Zeile 3 verlangt
Wiederlesen nach Neustart. D5 `last = Disk.read();` führt zu F7
`return Integer.parseInt(Files.readString(FILE));`.
F5 und F11 zeigen dieselbe Ablage. Für einen zweiten Zweck fehlt mir
eine Stelle. Ob jeder Abschluss gelingt, habe ich nicht geprüft.“
Welche Teile von P bleiben auch nach diesem Widerspruch richtig?

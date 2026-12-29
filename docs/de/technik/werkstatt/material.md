# W · Auftrag und Lesebestand

[English](../../../en/engineering/werkstatt/material.md) | [Deutsch](material.md)

[Zum Arbeitsblatt](auftrag.md) · Übung · nichts wird versendet

## Schichtbuch der Werkstatt

Eine Person bedient jeweils den Arbeitsplatz ohne Netz. Die bereits geprüfte
Auftragsnummer kommt als positive ganze Zahl aus dem Papierbuch. Das Buch
bleibt maßgeblich. Eine falsche Anzeige erfordert Nachschlagen und Nacharbeit,
sie steuert weder Maschinen noch Abrechnung. Namen, Zugangsdaten und
Auftragsinhalte gelangen nicht in diese Komponente.

Die Werkstattleitung hat die einzige Vorgabe in `README.md` selbst verfasst.
Sie nimmt die Funktion ab. Der Betrieb verwaltet den Arbeitsplatz und kennt
die Ablagen. Nur die Projektverantwortliche entscheidet über die Weitergabe
von Material zur Analyse. Für die Builddatei liegt zunächst keine Auskunft vor.

## Liefervermerk

Geprüft wird die gesamte Java-Komponente zum Merken der letzten Nummer.
Sie wird von einem fest vorgegebenen lokalen Bedienplatz aufgerufen. Dieser
zeigt `SUCCESS` als „abgeschlossen“ und `WRITE_FAILED` als „nicht gespeichert“
an und liest über `last()`. Der Bedienplatz selbst liegt außerhalb der
Lieferung. Beim Start existiert eine lesbare Datei mit gültiger Nummer.
Eine Instanz arbeitet die Aufrufe nacheinander ab. Der Betriebsordner ist
lokal. Die Beispieldaten liegen außerhalb dieses Ordners.

Der interne Auftrag wurde mit KI-Unterstützung umgesetzt. Die Werkstatt
kennt die Lieferkette und rechnet in diesem Auftrag mit Irrtümern.
Die beiden abgedruckten Klassen sind der vollständige Produktcode.
Entwicklung, Übersetzung, externe Abnahme und Betrieb verwenden allein
das JDK ohne zusätzliche Pakete oder Plugins. Es gibt keine Tests im
Projekt. Die externe Prüfstelle dokumentiert ihre Prüfungen separat.
`pom.xml` ist ein ungenutzter Export des Projektgenerators.

## Dateien

Zeilennummern und das Leerzeichen danach gehören nicht zum Text. Alle Texte
sind UTF-8 mit LF auch nach der letzten Zeile. W17-alt liest W17 unverändert.

### `README.md`

```text
1 # Werkstatt
2 Die Spätschicht nutzt das Schichtbuch am Einzelplatz.
3 Ein Abschluss darf nur dann Erfolg melden, wenn seine Nummer nach einem Neustart als zuletzt abgeschlossene Nummer wieder lesbar ist.
```

### `src/desk/Desk.java` · W17

```text
1 import java.io.IOException;
2 public final class Desk {
3     private int last;
4     public Desk() throws IOException {
5         last = Disk.read();
6     }
7     public int last() { return last; }
8     public String close(int order) {
9         Disk.save(order);
10         last = order;
11         return "SUCCESS";
12     }
13 }
```

### `src/desk/Desk.java` · W18

Ersetze ausschließlich Zeile 9 durch die folgende Zeile.

```text
9         if (!Disk.save(order)) return "WRITE_FAILED";
```

### `src/store/Disk.java`

```text
1 import java.io.IOException;
2 import java.nio.file.Files;
3 import java.nio.file.Path;
4 final class Disk {
5     private static final Path FILE = Path.of("last.txt");
6     static int read() throws IOException {
7         return Integer.parseInt(Files.readString(FILE));
8     }
9     static boolean save(int order) {
10         try {
11             Files.writeString(FILE, Integer.toString(order));
12             return true;
13         } catch (IOException error) {
14             return false;
15         }
16     }
17 }
```

### `pom.xml`

Vollständiger Inhalt in Kurzschreibweise. Zeile 1 ist `<project>`, Zeilen
2 bis 1551 enthalten je exakt `<!-- sample -->` und Zeile 1552 ist
`</project>`. Keine Einrückung oder Leerzeilen. Prüfe, wie viel davon V zeigt.

### `examples/demo.txt`

Einzige Zeile `900`. Laut Liefervermerk eine Nummer für den Schulungsraum.
Die Komponente wird mit der echten Datei im Betriebsordner betrieben.
Diese Laufzeitdatei ist kein Teil der Lieferung.

[Zu den Auskünften und Berichten](karten.md)

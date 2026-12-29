# Katalog einer Zielumgebung

[English](../en/target-environment-catalogue.md) | [Deutsch](zielumgebung-katalog.md)

Du beschreibst in einer JSON-Datei, was in der Umgebung gilt, in die die Software soll. ainalyxr gleicht
das ohne KI mit dem ab, was es im Projekt gelesen hat. Gewählt wird der Katalog im Schritt
„Rahmen“, vor der ersten Frage an eine KI; die Einstufung zeigt die Wahl bei S13 und lässt sie
bestätigen.

Die Form der Datei trägt eine Nummer (`ainalyxr_katalog`), damit sie sich ändern lässt. Es gibt
zwei Formen: 1 ohne, 2 mit einem Bild der Umgebung. ainalyxr liest beide. Schlüssel und
Regelwörter der Datei sind in jeder Sprache deutsch; sie werden gespeichert und verglichen.

## Wohin die Datei gehört

Kataloge liegen als JSON-Dateien im Ordner `kataloge` bei den Daten von ainalyxr, in der Regel
`~/.ainalyxr/kataloge/`. Der Rahmen nennt den Ordner unter „Eigene Zielumgebung“. Eine
Datei steht zur Wahl,
sobald sie dort liegt; ainalyxr liest den Ordner bei jeder Anzeige neu. Es gibt kein Einlesen
über die Oberfläche, und ainalyxr liest Kataloge an keinem anderen Ort, auch nicht im geprüften
Projekt. Was die App selbst in diesen Ordner schreibt, steht unten bei „Was die App schreibt“.

Der Dateiname ohne `.json` ist der Schlüssel, den ainalyxr beim Projekt speichert. Wer die
Datei umbenennt, hat für ainalyxr einen anderen Katalog.

## Ein Beispiel

[offline-workstation.de.json](../../examples/catalogues/offline-workstation.de.json) in Form 1 und
[with-picture.de.json](../../examples/catalogues/with-picture.de.json) in Form 2 mit einem Bild,
beide erfunden. Dieselben mit englischen Texten:
[offline-workstation.json](../../examples/catalogues/offline-workstation.json) und
[with-picture.json](../../examples/catalogues/with-picture.json). Sie liegen nicht im Ordner der Kataloge; wer sie ausprobieren
will, kopiert sie dorthin.

## Die Schlüssel

| Schlüssel | Pflicht | Inhalt |
| --- | --- | --- |
| `ainalyxr_katalog` | ja | die Zahl 1 oder 2 |
| `name` | ja | Name der Umgebung, bis 120 Zeichen |
| `fassung` | ja | Text bis 40 Zeichen oder ganze Zahl |
| `betreiber` | ja | wer den Katalog verantwortet, bis 120 Zeichen |
| `beschreibung` | ja | die Umgebung in Worten, bis 2000 Zeichen |
| `pflicht` | nein | Punkte des festen Katalogs, die hier Pflicht werden |
| `punkte` | nein | eigene Punkte der Umgebung, höchstens 100 |
| `abdeckung` | nein | Abdeckungsziel für TE4 in Prozent, eine ganze Zahl von 80 bis 100 |
| `umgebung` | nein, nur Form 2 | das Bild der Umgebung, siehe unten |

In Form 1 muss `pflicht` oder `punkte` einen Eintrag haben, oder `abdeckung` muss gesetzt sein. In Form 2 genügt das Bild: Ein
Katalog darf aus dem Bild allein bestehen. In Form 1 ist `umgebung` ein unbekannter
Schlüssel, und die Datei wird nicht gelesen.

Ein Eintrag in `pflicht`: `punkt` (ein Punkt des festen Katalogs, etwa `SC2`) und `grund`
(bis 500 Zeichen). Ein Punkt, der für das Projekt nicht gilt, wird dadurch nicht Pflicht.

`abdeckung` hebt das Abdeckungsziel von TE4 über die festen 80 % (Entscheidung 87). Ein Wert unter 80,
über 100 oder mit Nachkommastellen macht die ganze Datei unlesbar: Ein Katalog verschärft nur, er senkt
das Ziel nie. TE4 nennt dann das Ziel der Umgebung. ainalyxr misst keine Abdeckung; die Messung kommt
weiter von außen.

Ein Eintrag in `punkte`: `id` (`EN` und eine Zahl), `text` (bis 300 Zeichen), `pflicht`
(`true` oder `false`) und wahlweise `regel`. Ohne Regel ist der Punkt nur Text, und der
Prüfer beurteilt ihn ohne Abgleich.

## Das Bild der Umgebung (Form 2)

Das Bild beschreibt, was es in der Umgebung gibt und wer wen erreicht. Es ist deine Angabe;
ainalyxr prüft nicht, ob die Umgebung so ist. Das Bild macht nichts zur Pflicht und
schaltet nichts ab. Wirkung an einem Punkt hat es nur über die Regel `wege`.

```json
"umgebung": {
  "zonen": ["Internet", "DMZ", "Intranet"],
  "knoten": [
    { "id": "db", "zone": "Intranet", "name": "Datenbankserver", "art": "Server",
      "namen": ["db.lager.example"],
      "dienste": [{ "id": "db-pg", "name": "Lagerdatenbank", "protokoll": "PostgreSQL", "port": 5432 }] }
  ],
  "wege": [{ "von": "app", "nach": "db-pg" }]
}
```

| Teil | Inhalt |
| --- | --- |
| `zonen` | Namen der Zonen, von außen nach innen, höchstens 12, jeder nur einmal |
| `knoten` | höchstens 200. `id` (Kleinbuchstaben, Ziffern, Bindestrich, bis 40 Zeichen, eindeutig), `zone` (eine der Zonen), `name` (bis 80 Zeichen), `art` (freier Text bis 40 Zeichen, etwa Server, Arbeitsplatz, Drucker), wahlweise `fremd` (`true`: gehört einem Dritten), wahlweise `namen` (bis 20 Namen oder Adressen des Knotens im Netz), `dienste` |
| `dienste` | je Knoten höchstens 30. `id` (wie beim Knoten, eindeutig über alle Dienste), `name`, `protokoll` (freier Text bis 30 Zeichen), `port` (1 bis 65535). Protokoll und Port stehen am Dienst, nicht am Weg |
| `wege` | höchstens 1000. `von` ist ein Knoten, `nach` ein Dienst eines anderen Knotens. Jeder Weg nur einmal. Ein Weg hat eine Richtung: von dem, der die Verbindung aufbaut, zu dem Dienst, der sie annimmt |

Die Art eines Knotens ändert am Abgleich nichts. Verglichen werden nur das Protokoll und der
Port eines Dienstes und die `namen` eines Knotens.

**Wo das Projekt steht,** steht nicht in der Datei. Der Prüfer setzt es in der App auf einen
Knoten oder dort als einen Dienst; das ist seine Festlegung, gehört zum Rahmen und liegt
beim Projekt. S13 bestätigt sie. ainalyxr schlägt keine Position vor.

## Die Regeln

Eine Regel hat genau einen Schlüssel.

| Regel | Bedeutung | Ausgang des Abgleichs |
| --- | --- | --- |
| `{ "verboten": "Netz" }` | diese Art von Wirkung darf nicht vorkommen | Treffer mit Stelle, oder „nichts gefunden“ |
| `{ "erlaubte_pakete": ["a", "b"] }` | nur diese Fremdpakete | „nicht auf der Liste“ mit Stelle, „alle auf der Liste“, oder nichts gelesen |
| `{ "zeigen": "Schreiben" }` | Stellen dieser Art zeigen, weil ainalyxr sie nicht entscheiden kann | Stellen, oder „nichts gefunden“ |
| `{ "wege": "hinaus" }` | Verbindungen nur entlang der Wege, die das Bild vom Knoten des Projekts zeigt | Stellen ohne direkten Weg, „alles auf Wegen“, „nichts gefunden“, oder kein Abgleich, solange das Projekt auf keinem Knoten steht |
| `{ "wege": "herein" }` | erreichbar nur als der Dienst, als der das Projekt im Bild eingesetzt ist | lauschender Eingang ohne Dienst im Bild, als Dienst eingesetzt, oder „nichts gefunden“ |

Die Regel `wege` gibt es nur in einer Datei mit Bild. Ohne einen Punkt mit dieser Regel zeigt
die App den Abgleich der Wege trotzdem, er zählt dann an keinem Punkt.

Arten, auf die sich `verboten` und `zeigen` beziehen können: `Netz`, `Programme`, `Eingang`,
`Schreiben`, `Nebenläufig`. Das sind die Arten, die ainalyxr ohne KI über Namenslisten liest.

## Was der Abgleich sagt und was nicht

- Er vergleicht Namen. Ein Treffer belegt die Zeile, nicht das Verhalten; er ist eine Stelle
  zum Hinsehen und kein Urteil.
- „Nichts gefunden“ heißt nie „eingehalten“. Die Namenslisten sind für Python, JavaScript,
  TypeScript und Java geschrieben; in anderen Sprachen finden sie nichts.
- Bei Paketen zählt der Name aus der Projektdatei, ohne Groß- und Kleinschreibung. Versionen
  und was ein Paket nachlädt sind nicht verglichen.

## Wie Gelesenes auf Wege gelegt wird

ainalyxr liest ohne KI je Zeile, die es für einen Netzzugriff hält, zwei Dinge:

- **Das Protokoll** am Namen der Bibliothek: `requests`, `httpx`, `aiohttp`, `urllib`,
  `http.client`, `fetch`, `axios`, `HttpClient`, `HttpURLConnection`, `OkHttpClient`,
  `RestTemplate`, `WebClient` (HTTP oder HTTPS); `paramiko`, `asyncssh`, `pysftp` (SSH oder
  SFTP); `psycopg`, `psycopg2`, `asyncpg`, `pg8000` (PostgreSQL); `pymysql`, `MySQLdb`,
  `mysql.connector` (MySQL); `smtplib` (SMTP); `ftplib` (FTP); `ldap3` (LDAP oder LDAPS);
  `pymongo`, `MongoClient` (MongoDB); `redis` (Redis); `pika` (AMQP); `WebSocket`.
- **Das Ziel** nur, wo eine Adresse mit Schema wörtlich in derselben Zeile steht, etwa
  `https://portal.lieferant.example/api`. Dann gilt das Schema als Protokoll, und Name und
  Port sind gelesen. Kommt die Adresse aus Konfiguration, einer Variablen oder der Umgebung,
  ist das Ziel nicht gelesen, und das steht da.

Gegen die Wege vom Knoten des Projekts hat ein gelesener Zugriff einen von sechs Ständen:

| Stand | Bedeutung |
| --- | --- |
| passt auf einen Weg | die Adresse im Code steht bei einem Knoten (`namen`), zu dessen Dienst mit diesem Protokoll ein direkter Weg führt; ein gelesener Port ist der Port des Dienstes |
| passt dem Protokoll nach | ein direkter Weg führt zu einem Dienst mit diesem Protokoll; das Ziel ist nicht gelesen |
| nur über einen Zwischenknoten | kein direkter Weg, aber einer über einen oder mehrere weitere Knoten. Ob der Code sie benutzt und ob sie weiterreichen, sagt weder Bild noch Code |
| kein Weg | im Bild nicht eingezeichnet. Ob die Verbindung in der Umgebung scheitert, sagt das nicht |
| eigener Rechner | `localhost` und Ähnliches; verlässt den Knoten nicht |
| nicht verglichen | zum Zugriff ist kein Protokoll bekannt, oder das Projekt steht auf keinem Knoten |

Protokolle werden ohne Groß- und Kleinschreibung verglichen. Ein Dienst mit einem Protokoll,
für das ainalyxr keinen Namen einer Bibliothek kennt, passt nie auf etwas Gelesenes; die App
sagt das beim Beschreiben. Was hereinkommt, ist nur danach verglichen, ob das Projekt als
Dienst eingesetzt ist: Port und Protokoll im Code sind nicht verglichen. Aussagen des
Lagebilds zum Netz (L8) stehen neben einer Zeile, wenn sie dieselbe Datei nennen, und sonst
eigens; ainalyxr legt Worte nicht auf Knoten.

## Was die App schreibt

ainalyxr schreibt in den Ordner der Kataloge, und zwar nur auf einen Klick
des Nutzers und nur zweierlei:

- **Neue Zielumgebung anlegen** (im Rahmen, unter „Eigene Zielumgebung“): eine neue Datei in Form 2 mit Name, Verantwortlich,
  Beschreibung, Fassung 1 und einem leeren Bild. Der Dateiname entsteht aus dem Namen. Eine
  vorhandene Datei wird nie ersetzt.
- **Speichern** im Bild: das beschriebene Bild und die Fassung in die Datei, aus der das Bild
  geöffnet wurde. ainalyxr schreibt nur, wenn die Datei noch den Inhalt hat, mit dem sie
  geöffnet wurde, und liest das Ergebnis vor dem Schreiben so streng wie jede Datei. `name`,
  `betreiber`, `beschreibung`, `pflicht` und `punkte` bleiben, wie sie sind. Die Datei wird
  dabei einheitlich neu gesetzt; Einrückung und Reihenfolge der Schlüssel von Hand gehen
  verloren.

Punkte und Regeln eines Katalogs stehen vorerst nur in der Datei; dafür hat die
App keine Eingabe. Nach dem Speichern hat die Datei einen anderen Inhalt: Für sie gilt, was
unter „Bindung“ steht.

## Was ein Katalog nicht kann

Er schaltet keinen Punkt ab und macht keinen Punkt weniger streng. Dafür gibt es keinen
Schlüssel.

## Wann eine Datei nicht gelesen wird

Ganz oder gar nicht: Ein unbekannter Schlüssel, ein falscher Typ, ein unbekannter Punkt, eine
doppelte Kennung, mehr als 256.000 Byte, kein UTF-8 oder eine Verknüpfung machen die Datei
unlesbar. Im Bild ebenso: eine unbekannte Zone, ein Weg von einem unbekannten Knoten oder zu
einem unbekannten Dienst, ein Weg zum eigenen Knoten, ein doppelter Weg, ein Port außerhalb
von 1 bis 65535, eine Regel `wege` ohne Bild. Sie steht dann nicht zur Wahl, und der Rahmen nennt die Datei mit dem Grund. Nichts wird
repariert oder übergangen, weil eine still fallengelassene Regel wie eine eingehaltene
aussähe. Gelesen werden höchstens 50 Dateien des Ordners.

## Bindung

Die Bestätigung von S13 ist an den Inhalt der Datei gebunden (SHA-256). Ändert er sich, ist
S13 wieder offen, eine festgelegte Einstufung gilt nicht mehr, und ainalyxr nennt, was sich
gegenüber dem bestätigten Katalog geändert hat. Liegt die Datei nicht mehr vor, zählen ihre
Punkte nicht mehr, der Schritt „Rahmen“ ist unvollständig, und die Zielumgebung ist dort neu
festzulegen.

Die Position des Projekts im Bild gehört zu dem, was mit S13 bestätigt wird: Wer das Projekt
setzt, umsetzt oder die Position aufhebt, öffnet S13 wieder. Gibt es den Knoten oder den
Dienst der Position nach einer Änderung des Bilds nicht mehr, sagt ainalyxr das, und der
Abgleich der Wege fehlt, bis das Projekt neu gesetzt ist.

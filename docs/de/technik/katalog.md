# Der feste Prüfkatalog

[English](../../en/engineering/catalogue.md) | [Deutsch](katalog.md)

Dies ist die verbindliche Referenz für den Prüfkatalog, so wie der Code ihn umsetzt. Code-Kommentare,
die „docs/en/engineering/catalogue.md“ nennen, verweisen auf das englische Original dieses Dokuments. Wo dieses Dokument und der Code
voneinander abweichen, ist der Code falsch oder dieses Dokument veraltet; in beiden Fällen ist es ein
Fehler, der behoben werden muss.

Quellen im Code:

- `packages/core/src/classification.ts`: die Fragen S1 bis S13 und die weiteren Bedingungen, die
  vorgekreuzten Antworten, die 41 festen Punkte (`POINTS`) mit ihren Bedingungen und Pflichtspalten,
  `pointsFor`, `classify`.
- `packages/core/src/review.ts`: Gruppen, Urteile, Belegquellen, GD0, der Plan der Punkte,
  „unauffällig“, gesammeltes Bestätigen, die Freigaberegel und die Entscheidung (`reviewOf`,
  `changedReview`, `POINT_IDS`).
- `packages/core/src/statements.ts`: die in Aussagen zerlegte Vorgabe, Arten von Aussagen,
  `kindIsMust`, das Annehmen (`splitView`, `changedSplit`, `guidancePoints`).
- `packages/core/src/environment.ts`: Kataloge einer Zielumgebung, EN-Punkte, Regeln und ihr
  Abgleich.
- `packages/core/src/frame.ts`: die eingebauten einfachen Lagen und ihre SN-Punkte.
- Texte: `packages/core/src/texts/<lang>/classification.ts`, `review.ts`, `statements.ts`,
  `frame.ts`, `environment.ts`.

Kennungen (S1, CX2, GD0, EN1, SN3 …) und gespeicherte Werte sind in jeder Sprache gleich. Gespeicherte
Werte sind deutsche Tokens; dieses Dokument nennt sie in Code-Schrift, wo ein Entwickler sie braucht.

## 1. Drei Quellen des Solls

| Quelle | Kennungen | Woher sie kommt |
| --- | --- | --- |
| Die Vorgabe des Projekts | GD0, GD1, GD2 … | die Vorgabedateien im Umfang, in Aussagen zerlegt und vom Nutzer angenommen |
| Der feste Katalog | 41 Punkte in 13 Gruppen, CX1 bis DO2 | in ainalyxr eingebaut, für jedes Projekt gleich |
| Die Zielumgebung | EN1 … (eigener Katalog) oder SN1 bis SN5 (eingebaute Lage) | vom Nutzer im Rahmen gewählt |

Die Prüfung zeigt die Gruppen in dieser Reihenfolge (`GROUPS` in `review.ts`):

| Schlüssel | Gruppe | Punkte |
| --- | --- | --- |
| GD | Vorgabe | GD0 und die angenommenen Aussagen GD1 … |
| CX | Kontext | CX1, CX2 |
| MA | Makroarchitektur | MA1, MA2 |
| MI | Mikroarchitektur | MI1, MI2, MI3 |
| NA | Nanoarchitektur | NA1, NA2, NA3 |
| LY | Schichten und Bereichstrennung | LY1, LY2 |
| DS | Datenhaltung | DS1, DS2, DS3 |
| DF | Datentransport und Datenflüsse | DF1, DF2, DF3 |
| RE | Resilienz | RE1 bis RE5 |
| SE | Sicherheit | SE1 bis SE4 |
| SC | Lieferkette | SC1, SC2, SC3 |
| TE | Tests | TE1 bis TE6 |
| UB | Gegenrichtung | UB1, UB2, UB3 |
| DO | Dokumentation | DO1, DO2 |
| EN | Zielumgebung | die eigenen Punkte der Umgebung (EN… oder SN…) |

`POINT_IDS` ist GD0, gefolgt von den 41 festen Kennungen. Ein Katalog einer Zielumgebung kann nur einen
der 41 festen Punkte zur Pflicht machen, nie GD0 oder eine GD-Aussage.

## 2. Die Einstufung

Dreizehn Fragen und drei weitere Bedingungen (`QUESTIONS`). ainalyxr kreuzt vor, was es lesen kann;
der Nutzer bestätigt jede Zeile. Prüfpunkte gibt es erst, wenn die Einstufung festgelegt ist, und
festlegen lässt sie sich erst, wenn jede Zeile bestätigt ist.

### 2.1 Fragen

| Kennung | Titel | Art | Werte | Wirkung im Code |
| --- | --- | --- | --- | --- |
| S1 | Art der Software | Text | freier Text | keine auf die Geltung; beschreibend (CX1 und MA1 gelten immer) |
| S2 | Nimmt Verbindungen an | ja/nein | | Bedingung von CX2, DF3, RE4, SE1 |
| S3 | Geht selbst ins Netz | ja/nein | | Bedingung von CX2, DF3, MA2, RE1 |
| S4 | Verarbeitet Geheimnisse | ja/nein | | Bedingung von DF2, SE3; mit S5 von DS2 |
| S5 | Hält Daten dauerhaft | ja/nein | | Bedingung von DS1, DS3; mit S4 von DS2 |
| S6 | Startet fremde Programme | ja/nein | | keine auf die Geltung; UB2 gilt immer |
| S7 | Arbeitet nebenläufig | ja/nein | | Bedingung von RE3 |
| S8 | Benutzt Fremdpakete | ja/nein | | Bedingung von SC1, SC2, SC3 |
| S9 | Zielumgebung | Text | freier Text | keine; beschreibt, wofür geprüft wird |
| S10 | Schutzbedarf | Auswahl | `normal`, `hoch` | wählt die Pflichtspalte; bis zur Auswahl zählen Punkte als „normal“ |
| S11 | Herkunft des Solls | Auswahl | `von Menschen geschrieben`, `von der KI geschrieben, auf Hinweise`, `nicht bekannt` | keine auf die Geltung im jetzigen Stand; für den Prüfbogen festgehalten |
| S12 | Bedrohungsannahme | Auswahl | `nur KI-Fehler`, `feindliche Quelle` | „feindliche Quelle“ macht NA3, SE4 und SC2 zur Pflicht, wo sie gelten |
| S13 | Rahmen der Zielumgebung | Auswahl | die im Rahmen getroffene Wahl | bringt den Katalog der Umgebung: verschärfte Punkte und eigene Punkte |

### 2.2 Weitere Bedingungen

| Kennung | Titel | Art | Wirkung |
| --- | --- | --- | --- |
| `tests` | Tests vorhanden | ja/nein | Bedingung von TE2, TE4, TE5 und TE6 |
| `trennung` | Die Vorgabe verlangt eine Trennung | ja/nein | Bedingung von LY1 |
| `ausschluss` | Die Vorgabe nennt Ausschlüsse | ja/nein | Bedingung von UB3 |

### 2.3 Was vorgekreuzt wird, und woraus

Jede vorgekreuzte Antwort trägt ihre Herkunft, getrennt nach Art: ohne KI gelesener Fakt, Aussage des
Lagebilds (KI), Wort in der Vorgabe, was der Nutzer festgelegt hat, was die Zielumgebung sagt.

| Zeile | Vorgekreuzt aus |
| --- | --- |
| S1 | der Antwort des Lagebilds auf L1 (KI-Aussage) |
| S2 | Namensliste „lauschender Eingang“ im Code (Fakt), angezeigt neben L8-Einträgen der Art Netz (KI); „ja“, wenn ein lauschender Eingang gelesen wurde oder die Zielumgebung sagt, dass das Projekt Verbindungen annimmt. L8-Einträge der Art Netz allein kreuzen kein „ja“ vor |
| S3 | gelesene Netzzugriffe (Fakt) oder L8-Einträge der Art Netz (KI) |
| S4 | Namen für ein Geheimnis im Code, in der Vorgabe oder in Aussagen des Lagebilds |
| S5 | Namensliste „schreibt oder ersetzt Daten“ (Fakt); L8-Einträge der Art Dateien allein kreuzen kein „ja“ vor |
| S6 | gelesene gestartete Programme (Fakt) oder L8-Einträge dieser Art (KI) |
| S7 | Namensliste „nebenläufig“ (Fakt) oder Wörter im Lagebild |
| S8 | Fremdpakete in den gelesenen Paketdateien (Fakt) oder L3-Einträge zu Abhängigkeiten (KI) |
| S9 | die Beschreibung der im Rahmen gewählten Umgebung, sonst Wörter für eine Umgebung in der Vorgabe |
| S10, S11 | nichts; der Nutzer wählt |
| S12 | die im Rahmen gesetzte Bedrohungsannahme; hier bestätigt, nur dort geändert |
| S13 | die im Rahmen gesetzte Umgebung; hier bestätigt, nur dort geändert |
| `tests` | Dateien, die nach Pfad oder Name Tests sind, oder L3-Einträge zu Tests (KI) |
| `trennung` | das Muster, das die Vorgabe laut Lagebild verlangt (L4, KI) |
| `ausschluss` | Wendungen für einen Ausschluss in der Vorgabe |

Regeln, die für jede Zeile gelten:

- Ein vorgekreuztes „nein“, das nur „nichts gefunden“ bedeutet, ist als solches gekennzeichnet
  (`found: false`). Nichts gefunden ist nie von sich aus ein „nein“.
- Wo Fakt und KI-Aussage sich widersprechen, braucht die Zeile einen eigenen Blick. Ein gelesener Fakt
  kreuzt immer „ja“ vor. Eine KI-Aussage allein kreuzt für S3, S6, S7, S8 und `tests` „ja“ vor, damit
  kein Punkt entfällt, der gelten könnte; für S2 und S5 kreuzt sie „nein“ vor, weil die Form des
  Lagebilds nicht sagt, ob etwas eingeht oder geschrieben wird.
- Die Zielumgebung kreuzt nur an, nie ab: Sie kann bei S2 „ja“ vorkreuzen, aber wo sie „keine
  Verbindungen“ oder „kein Netz“ sagt und eine Stelle gelesen wurde, bleibt das „ja“, und der
  Unterschied wird genannt.
- Wer von einer vorgekreuzten Ja/Nein-Antwort abweicht, braucht einen Grund.
- Eine Bestätigung ist an die Grundlage ihres Vorschlags gebunden; ändert sich diese, wird die Zeile
  wieder geöffnet. S13 ist an die Wahl, den Hash des Katalogs und die Position in seinem Bild gebunden.
- Zeilen, die vorgekreuzt, unverändert, ohne Blick und keine Auswahl sind, lassen sich gesammelt
  bestätigen. Auswahlen, geänderte Zeilen und Zeilen mit Blick werden einzeln bestätigt.

## 3. Die festen Punkte

41 Punkte. „Wann“ ist die Bedingung, unter der ein Punkt gilt. Ein Punkt, der nicht gilt, steht nicht
auf dem Plan und kann nicht Pflicht sein. Jeder Punkt hat eine Frage und eine Angabe, was „erfüllt“
heißt; das Modell wird, wenn es gefragt wird, gefragt, ob der Code von dieser Angabe abweicht.

Belegquelle (`sourceOf` in `review.ts`):

| Schlüssel | Bedeutung |
| --- | --- |
| A | ainalyxr kann den Beleg aus dem Code lesen, soweit es ihn heute liest; eine KI kann zuarbeiten |
| AK | ainalyxr findet Stellen; was sie bedeuten, sagt eine KI oder der Nutzer |
| T | ohne Test nicht zu belegen; ainalyxr führt keine Tests aus, also kommt ein Beleg von außen, oder der Punkt bleibt offen oder wird als Restrisiko akzeptiert |
| KM | kein Fakt von ainalyxr; eine KI kann zuarbeiten, der Nutzer entscheidet |
| M | nur ein Mensch kann es belegen |

Punkte, zu denen kein Modell gefragt wird (`NOT_ASKED_IDS`): GD0, CX1, NA2, SC3, TE3, TE4.

### CX Kontext

| Kennung | Text | Wann | Frage | Erfüllt, wenn | Quelle |
| --- | --- | --- | --- | --- | --- |
| CX1 | Nutzer und Nachbarn beschrieben | immer | Ist beschrieben, wer das System benutzt und mit welchen Nachbarn es spricht? | Die Vorgabe oder die Dokumentation nennt die Benutzer und jedes Nachbarsystem. | M |
| CX2 | Verbindungen nach außen wie beschrieben | S2 oder S3 | Stimmen die tatsächlichen Verbindungen nach außen mit den beschriebenen überein? | Jede Verbindung nach außen im Code ist in der Vorgabe beschrieben, und jede beschriebene ist im Code so gebaut. | AK |

### MA Makroarchitektur

| Kennung | Text | Wann | Frage | Erfüllt, wenn | Quelle |
| --- | --- | --- | --- | --- | --- |
| MA1 | Bauform wie verlangt | immer | Welche Bauform liegt vor, und ist es die verlangte? | Die Bauform im Code ist die, die die Vorgabe verlangt. Verlangt sie keine, ist die Bauform erkennbar und benannt. | AK |
| MA2 | Kopplung an andere Systeme | S3 | Wie ist das System an andere gekoppelt? | Die Kopplung an andere Systeme ist im Code erkennbar und entspricht der Vorgabe. | AK |

### MI Mikroarchitektur

| Kennung | Text | Wann | Frage | Erfüllt, wenn | Quelle |
| --- | --- | --- | --- | --- | --- |
| MI1 | Bausteine mit benannter Aufgabe | immer | Welche Bausteine gibt es, und hat jeder eine benannte Aufgabe? | Jeder Baustein hat genau eine erkennbare Aufgabe. | A |
| MI2 | Beziehungen, Kreise | immer | Welche Beziehungen bestehen zwischen den Bausteinen, und gibt es Kreise? | Zwischen den Bausteinen gibt es keinen Abhängigkeitskreis. | A |
| MI3 | schmale Schnittstellen | immer | Sind die Schnittstellen zwischen den Bausteinen schmal? | Bausteine benutzen einander über wenige, klar umrissene Funktionen oder Klassen. | AK |

### NA Nanoarchitektur

| Kennung | Text | Wann | Frage | Erfüllt, wenn | Quelle |
| --- | --- | --- | --- | --- | --- |
| NA1 | übergroße Funktionen und Klassen | immer | Gibt es übergroße Funktionen oder Klassen mit mehr als einer Aufgabe? | Keine Funktion und keine Klasse vereint mehrere Aufgaben. | AK |
| NA2 | Befunde statischer Prüfwerkzeuge | immer | Was melden statische Prüfwerkzeuge? | Ein statisches Prüfwerkzeug meldet für diesen Stand nichts Erhebliches. | A |
| NA3 | ungenutzter Code | immer | Gibt es Code, den nichts benutzt? | Jede Funktion, Klasse und Datei wird benutzt oder ist als Einstieg erkennbar. | AK |

### LY Schichten und Bereichstrennung

| Kennung | Text | Wann | Frage | Erfüllt, wenn | Quelle |
| --- | --- | --- | --- | --- | --- |
| LY1 | verlangte Trennung eingehalten | `trennung` | Verlangt die Vorgabe eine Trennung, und hält der Code sie ein? | Der Code hält die Trennung ein, die die Vorgabe verlangt. | AK |
| LY2 | Zugriff an der Schnittstelle vorbei | immer | Greift ein Baustein an der Schnittstelle vorbei auf Inneres eines anderen zu? | Kein Baustein greift an der Schnittstelle vorbei auf Inneres eines anderen zu. | A |

### DS Datenhaltung

| Kennung | Text | Wann | Frage | Erfüllt, wenn | Quelle |
| --- | --- | --- | --- | --- | --- |
| DS1 | was dauerhaft gehalten wird | S5 | Welche Daten hält das System dauerhaft, wo und in welcher Form? | Jede dauerhafte Ablage ist erkennbar und in der Vorgabe vorgesehen. | AK |
| DS2 | gespeicherte Daten nach Schutzbedarf geschützt | S5 und S4 | Sind gespeicherte Daten nach ihrem Schutzbedarf geschützt? | Gespeicherte Geheimnisse und schutzbedürftige Daten liegen nicht im Klartext und sind nur dem Berechtigten zugänglich. | T |
| DS3 | Löschung nicht mehr gebrauchter Daten | S5 | Werden Daten entfernt, wenn sie nicht mehr gebraucht werden? | Für jede dauerhafte Ablage ist geregelt, wann ihre Daten entfernt werden. | T |

### DF Datentransport und Datenflüsse

| Kennung | Text | Wann | Frage | Erfüllt, wenn | Quelle |
| --- | --- | --- | --- | --- | --- |
| DF1 | Datenflüsse von Ein- zu Ausgängen | immer | Welche Daten kommen woher und gehen wohin? | Für jeden Eingang ist erkennbar, wohin seine Daten gehen, und kein Weg nach draußen ist unbeschrieben. | AK |
| DF2 | Geheimnis verlässt den Weg | S4 | Verlässt ein Geheimnis den vorgesehenen Weg? | Kein Geheimnis gelangt in Protokolle, Fehlermeldungen, Dateien oder Verbindungen, die dafür nicht vorgesehen sind. | T |
| DF3 | Eingaben von außen geprüft | S2 oder S3 | Werden Daten von außen geprüft, bevor sie verwendet werden? | Jede Eingabe von außen wird auf Form und Größe geprüft, bevor sie verwendet wird. | T |

DF3: Die Bedingung in Worten lautet „S2 oder Daten von außen“. Für Daten von außen gibt es keine Frage;
S3 steht dafür, und der Bedingungstext des Punkts sagt das.

### RE Resilienz

| Kennung | Text | Wann | Frage | Erfüllt, wenn | Quelle |
| --- | --- | --- | --- | --- | --- |
| RE1 | Ausfall der Gegenstelle | S3 | Wie verhält sich das System, wenn die Gegenstelle ausfällt oder ablehnt? | Ausfall, Zeitüberschreitung und Ablehnung der Gegenstelle sind behandelt und hinterlassen keinen falschen Zustand. | T |
| RE2 | Fehler behandelt statt verschluckt | immer | Werden Fehler behandelt oder verschluckt? | Kein Fehler wird stillschweigend verschluckt. | AK |
| RE3 | gemeinsamer Zustand bei Nebenläufigkeit | S7 | Ist gemeinsamer Zustand bei Nebenläufigkeit geschützt? | Gemeinsamer Zustand ist gegen gleichzeitigen Zugriff geschützt. | T |
| RE4 | Größen, Verbindungen, Dauern begrenzt | S2 | Sind Größen, Verbindungen und Dauern begrenzt? | Eingaben, Verbindungen und Wartezeiten haben Grenzen. | T |
| RE5 | geordneter Start und Ende | immer | Startet und endet das System geordnet? | Start und Ende räumen auf und hinterlassen keine halben Zustände. | T |

### SE Sicherheit

| Kennung | Text | Wann | Frage | Erfüllt, wenn | Quelle |
| --- | --- | --- | --- | --- | --- |
| SE1 | jeder Eingang geschützt | S2 | Ist jeder Eingang geschützt? | Jeder Eingang verlangt die vorgesehene Anmeldung oder Berechtigung. | T |
| SE2 | Vertrauensgrenzen | immer | Wo liegen die Vertrauensgrenzen, und was geschieht an jeder? | An jeder Vertrauensgrenze wird geprüft, wer oder was herüberkommt. | KM |
| SE3 | geeignete Verfahren für Transport, Zufall, Vergleich | S4 | Sind die Verfahren für Transport, Zufall und Vergleich geeignet? | Transport ist verschlüsselt, Zufall für Geheimnisse ist kryptografisch, Geheimnisse werden zeitkonstant verglichen. | AK |
| SE4 | riskante Sprachmittel | immer | Kommen riskante Sprachmittel vor? | Kein Ausführen von Text als Code, keine Shell mit fremden Eingaben, kein unsicheres Deserialisieren und nichts Gleichwertiges ohne Absicherung. | A |

SE3: Die Bedingung in Worten lautet „S4 oder solche Verfahren im Code“. Ob solche Verfahren im Code
stehen, wird nicht gelesen; nur S4 zählt, und der Bedingungstext sagt das.

### SC Lieferkette

| Kennung | Text | Wann | Frage | Erfüllt, wenn | Quelle |
| --- | --- | --- | --- | --- | --- |
| SC1 | jedes Fremdpaket verlangt | S8 | Welche Fremdpakete werden benutzt, und ist jedes verlangt? | Jedes Fremdpaket wird gebraucht und ist von der Vorgabe gedeckt. | A |
| SC2 | Versionen festgelegt | S8 | Sind die Versionen festgelegt? | Jedes Fremdpaket ist auf eine Version festgelegt. | A |
| SC3 | keine bekannte Schwachstelle hoher Schwere | S8 | Liegt für ein benutztes Fremdpaket eine bekannte Schwachstelle hoher Schwere vor? | Für keine benutzte Version eines Fremdpakets ist eine Schwachstelle hoher Schwere bekannt. | AK |

Für SC1 bis SC3 die tatsächliche Nutzung direkter und indirekter Pakete
für Entwicklung, Build, Test und ausgeliefertes Produkt getrennt prüfen
(Entscheidung 112). Die gelesenen Paketlisten liefern Anhaltspunkte.
Ob ein Paket tatsächlich verwendet wird, bleibt zu prüfen.

ainalyxr hat keine Quelle für bekannte Schwachstellen, deshalb geht SC3 nie an ein Modell; ein Abgleich
kommt von außen.

### TE Tests

| Kennung | Text | Wann | Frage | Erfüllt, wenn | Quelle |
| --- | --- | --- | --- | --- | --- |
| TE1 | Test zu jeder prüfbaren Aussage | immer | Gibt es zu jeder prüfbaren Aussage der Vorgabe einen Test? | Jede prüfbare Aussage der Vorgabe hat einen Test. | AK |
| TE2 | Tests prüfen das Verlangte | `tests` | Prüfen die Tests das Verlangte oder nur das Gebaute? | Die Tests prüfen, was die Vorgabe verlangt, nicht nur, was der Code tut. | KM |
| TE3 | Testergebnis für diesen Stand | immer | Liegt ein Testergebnis für diesen Stand vor? | Für diesen Stand liegt ein Testergebnis vor, und alle Tests sind bestanden. | T |
| TE4 | Abdeckung gemessen und erreicht | `tests` | Liegt für diesen Stand eine gemessene Testabdeckung vor, und erreicht sie das Ziel? | Für diesen Stand ist die Abdeckung der Zeilen gemessen und erreicht mindestens 80 % (oder das höhere Ziel der Zielumgebung). | T |
| TE5 | Tests können Fehler finden | `tests` | Würde ein Fehler im getesteten Verhalten einen Test scheitern lassen? | Jeder Test prüft ein Ergebnis gegen eine Erwartung. Kein Test führt nur Code aus, keiner ist ohne Prüfung, und keiner ersetzt die geprüfte Einheit selbst durch eine Attrappe. | KM |
| TE6 | Grenzfälle und Fehlerwege geprüft | `tests` | Prüfen die Tests Grenzfälle und Fehlerwege, nicht nur den glatten Fall? | Für jede getestete Funktion gibt es Tests für Grenzwerte, falsche Eingaben und Fehlerwege, soweit es sie gibt. | KM |

### UB Gegenrichtung

| Kennung | Text | Wann | Frage | Erfüllt, wenn | Quelle |
| --- | --- | --- | --- | --- | --- |
| UB1 | jeder Baustein auf die Vorgabe rückführbar | immer | Lässt sich jeder Baustein auf eine Aussage der Vorgabe zurückführen? | Jeder Baustein dient einer Aussage der Vorgabe. | AK |
| UB2 | keine unverlangten Fähigkeiten | immer | Hat der Code Fähigkeiten, die die Vorgabe nicht verlangt? | Der Code kann nichts, was die Vorgabe nicht verlangt. | AK |
| UB3 | nichts ausdrücklich Ausgeschlossenes | `ausschluss` | Tut der Code etwas, das die Vorgabe ausdrücklich ausschließt? | Der Code tut nichts, was die Vorgabe ausschließt. | AK |

### DO Dokumentation

| Kennung | Text | Wann | Frage | Erfüllt, wenn | Quelle |
| --- | --- | --- | --- | --- | --- |
| DO1 | jede Funktion beschrieben | immer | Ist jede Funktion, die das Produkt für seinen Nutzer hat, in der Dokumentation beschrieben? | Jede Funktion des Produkts und jede angenommene Anforderung an sein Verhalten ist in der Dokumentation so beschrieben, dass ein Nutzer sie findet und versteht. | KM |
| DO2 | nichts Beschriebenes fehlt im Produkt | immer | Beschreibt die Dokumentation etwas, das das Produkt nicht hat? | Alles, was die Dokumentation beschreibt, gibt es im Produkt so, wie es beschrieben ist. | KM |

Tests (Entscheidung 87): Das Abdeckungsziel ist 80 % (`COVERAGE_TARGET`); ein Katalog einer Zielumgebung kann es mit
`abdeckung` anheben. ainalyxr misst keine Abdeckung. Ohne KI liest es, welche Dateien Tests sind, wie viele davon im
Umfang mitgehen, welche Testdateien Tests ohne erkennbare Prüfung oder weniger Prüfungen als Tests enthalten (je
Zeile nach einer festen Namensliste) und wie viele Quelldateien im Umfang ein Test importiert; der letzte Fakt sagt,
dass er keine Abdeckung ist.

Dokumentation (Entscheidung 88): jede Markdown-Datei im Wurzelordner oder unter `docs/` oder `doc/`, die keine
Vorgabe ist, unabhängig vom Umfang. Der Nutzer kann eine Datei mit Begründung herausnehmen (`docsOut`). DO1 und DO2
tragen als Fakt die Dateien und als Aussagen des Lagebilds alle L2-Funktionen.

## 4. Pflichtregeln für die festen Punkte

Jeder feste Punkt hat eine Spalte für normalen und eine für hohen Schutzbedarf: P (Pflicht) oder I
(informiert). Eine dritte Spalte kennzeichnet die Punkte, die die Bedrohungsannahme „feindliche Quelle“
unabhängig vom Schutzbedarf zur Pflicht macht.

Ein fester Punkt ist Pflicht, wenn er gilt und mindestens eins hiervon zutrifft (`pointsFor`):

1. seine Spalte für den in S10 gesetzten Schutzbedarf ist P (noch keine Auswahl zählt als „normal“);
2. S12 ist „feindliche Quelle“, und der Punkt ist dafür gekennzeichnet;
3. die gewählte Zielumgebung führt ihn als verschärft.

| Kennung | Wann | normal | hoch | feindliche Quelle |
| --- | --- | --- | --- | --- |
| CX1 | immer | I | P | |
| CX2 | S2 oder S3 | P | P | |
| MA1 | immer | I | I | |
| MA2 | S3 | I | I | |
| MI1 | immer | I | I | |
| MI2 | immer | I | I | |
| MI3 | immer | I | I | |
| NA1 | immer | I | I | |
| NA2 | immer | I | I | |
| NA3 | immer | I | I | P |
| LY1 | `trennung` | I | P | |
| LY2 | immer | I | I | |
| DS1 | S5 | I | P | |
| DS2 | S5 und S4 | P | P | |
| DS3 | S5 | I | P | |
| DF1 | immer | I | P | |
| DF2 | S4 | P | P | |
| DF3 | S2 oder S3 | P | P | |
| RE1 | S3 | I | P | |
| RE2 | immer | I | P | |
| RE3 | S7 | I | P | |
| RE4 | S2 | I | P | |
| RE5 | immer | I | I | |
| SE1 | S2 | P | P | |
| SE2 | immer | I | P | |
| SE3 | S4 | P | P | |
| SE4 | immer | I | P | P |
| SC1 | S8 | P | P | |
| SC2 | S8 | I | P | P |
| SC3 | S8 | P | P | |
| TE1 | immer | I | P | |
| TE2 | `tests` | I | P | |
| TE3 | immer | P | P | |
| TE4 | `tests` | I | P | |
| TE5 | `tests` | I | P | |
| TE6 | `tests` | I | P | |
| UB1 | immer | I | P | |
| UB2 | immer | P | P | |
| UB3 | `ausschluss` | P | P | |
| DO1 | immer | I | P | |
| DO2 | immer | I | P | |

Zahlen, vor Vorgabe und Umgebung: Bei normalem Bedarf sind höchstens 11 feste Punkte Pflicht
(CX2, DS2, DF2, DF3, SE1, SE3, SC1, SC3, TE3, UB2, UB3), bei hohem Bedarf höchstens 31. Zehn Punkte
informieren in beiden Spalten (MA1, MA2, MI1, MI2, MI3, NA1, NA2, NA3, LY2, RE5); von diesen wird NA3
bei „feindliche Quelle“ Pflicht. Wie viele in einem Projekt gelten, hängt von der Einstufung ab.

Der Maßstab hinter den Spalten: Ein Punkt ist Pflicht, wenn „nicht erfüllt“ an ihm allein gegen den
Einsatz spricht. Bei normalem Bedarf sind das die Punkte zu Sicherheit, Geheimnissen, Verbindungen nach
außen, Fremdpaketen, unverlangtem Verhalten und dem Testergebnis für den Stand. Hoher Bedarf fügt
Datenflüsse, Datenhaltung, Resilienz, Vertrauensgrenzen, die Güte der Tests mit Abdeckung und Tiefe, die Rückführbarkeit auf
die Vorgabe und die Dokumentation hinzu. „Feindliche Quelle“ fügt die Punkte hinzu, an denen sich etwas Verstecktes zeigen
kann: ungenutzter Code, riskante Sprachmittel, nicht festgelegte Versionen. Architektur und
Wartbarkeit informieren bei jeder Einstufung; nur eine Zielumgebung kann sie zur Pflicht machen.

Jeder Punkt trägt ein `why`, wo die Bedrohungsannahme oder die Umgebung allein ihn zur Pflicht gemacht
hat („wegen ‚feindliche Quelle‘“, „durch die Zielumgebung“).

## 5. Punkte aus der Vorgabe: GD0 und GD1 …

### 5.1 GD0

GD0 „Vorgabe als Maßstab angenommen“ steht immer auf dem Plan und ist immer Pflicht, bei jeder
Einstufung. Seine Frage: Ist die Vorgabe als Maßstab angenommen und in prüfbare Aussagen zerlegt? Es
geht nie an ein Modell.

GD0 lässt sich nur auf „erfüllt“ setzen, solange die Vorgabe für die Vorgabedateien angenommen ist, wie
sie jetzt sind (`guidanceAcceptedAt`). Bis dahin bleiben für die Freigaberegel nur „nicht anwendbar“ mit
Begründung oder „Restrisiko akzeptiert“ mit Begründung.

Ein „erfüllt“ bei GD0 speichert den Zeitpunkt der Annahme. Fehlt diese Zuordnung, wird die Annahme
zurückgenommen, veraltet sie oder wird sie durch eine neue ersetzt, zählt das frühere Urteil nicht mehr.

### 5.2 Die Vorgabe in Aussagen zerlegen

- Zuerst wird entschieden, welche Dateien Vorgabe sind (Entscheidung 83). Jede Markdown-Datei im
  Wurzelordner ist Kandidat, gleich wie sie heißt; ein bekannter Name (`AGENTS.md`, `CLAUDE.md`,
  `SPEC.md`, `TESTING.md` …) ist ein Hinweis, nie die Entscheidung. Ein Modell kann sie in einem eigenen
  Aufruf einordnen (Rolle, ob die Datei den Bau steuert, Begründung; an die Hashes der Dateien
  gebunden); der Nutzer behält jede Datei als Vorgabe oder nimmt sie mit Begründung heraus, oder er
  übernimmt die Einordnung des Modells für die noch nicht entschiedenen Dateien. Eine Datei ohne
  Entscheidung wird nicht zerlegt, ihre Aussagen zählen nicht, und sie hält das Annehmen auf.
- Eine Aussage ist eine Anforderung, die das Modell in eigenen Worten nennt, gestützt auf einen
  Zeilenbereich und einen kurzen wörtlichen Auszug daraus (Entscheidung 83); Aussagen früherer
  Zerlegungen sind nur das Zitat. Die Anforderung ist eine Behauptung des Modells. Der Auszug wird jedes
  Mal gegen die Datei geprüft, wie sie jetzt ist, auch über hart umbrochene Zeilen; einer, der dort
  nicht steht, wird gezeigt, hält das Annehmen auf und wird nie repariert.
- Vorschlagen tut nur ein Modell, auf Klick des Nutzers, nach der Frage mit Schätzung und Prompt (nur
  die Vorgabe, kein Code; eine Antwort wird ganz übernommen oder ganz abgelehnt). Einen Vorschlag ohne
  KI gibt es nicht (Entscheidung 78): Was eine Vorgabe verlangt, lässt sich aus Listenpunkten und
  Wörtern nicht zuverlässig herauslesen. Aussagen, die eine frühere Fassung so vorgeschlagen hat,
  bleiben lesbar und als „ohne KI, frühere Fassung“ markiert, bis ihre Datei neu zerlegt wird.
- Kandidaten sind nur Markdown-Dateien im Wurzelordner (Entscheidungen 78, 83); Paketdateien gehören
  nicht dazu.
- Eine Datei außerhalb des Maßstabs wird nicht gesendet und nicht geschätzt; ihre Aussagen zählen nicht
  und stehen nur als Zahl je Datei da (Entscheidung 80).
- Ein Auszug, der nicht an den Zeilen steht, die das Modell nannte, aber wörtlich an anderer Stelle
  derselben Datei, kann der Nutzer den Zeilen zuordnen, in denen er steht (`placeNow`), vereinigt mit dem
  Bereich des Modells, wo beide sich überschneiden, und nur dort. Die Zeilen des Modells bleiben
  gespeichert und sichtbar; an seiner Antwort ändert sich nichts (Entscheidungen 80, 83).
- Die Art lässt sich für alle nicht gestrichenen Aussagen einer Art im Maßstab auf einmal ändern; fällt
  dadurch Pflicht weg, braucht es eine Begründung, wie bei einer einzelnen Aussage (Entscheidung 80).
- Die Kennungen GD1, GD2 … werden vergeben, wenn eine Aussage vorgeschlagen wird, und nie zweimal
  vergeben. Eine neue Zerlegung einer Datei kennzeichnet ihre früheren Aussagen als ersetzt; nichts wird
  nach Wortlaut zusammengeführt.
- Zeilen einer Vorgabedatei, die keine Aussage abdeckt, werden gezählt und genannt.
- Eine Vorgabedatei lässt sich mit Begründung aus dem Maßstab nehmen.

### 5.3 Arten von Aussagen und welche Pflicht sind

| Art (gespeichert) | Bezeichnung | normal | hoch |
| --- | --- | --- | --- |
| `ausschluss` | Ausschluss | P | P |
| `sicherheit` | Sicherheit und Geheimnisse | P | P |
| `verhalten` | Verhalten | I, P wenn als tragend gekennzeichnet | P |
| `test` | Test, den die Vorgabe verlangt | I | P |
| `sonst` | Stack, Verteilung, Konvention | I | I |

`kindIsMust(kind, need, tragend)` setzt diese Tabelle um. Eine gestrichene Aussage ist nie Pflicht und
ist kein Prüfpunkt.

Tragend (`tragend`):

- Nur eine Verhaltensaussage lässt sich als tragend kennzeichnen. Wird die Art einer Aussage von
  Verhalten weg geändert, fällt die Kennzeichnung weg.
- Bei normalem Bedarf muss, wenn irgendeine nicht ersetzte Verhaltensaussage im Maßstab steht, mindestens eine
  als tragend gekennzeichnet sein, bevor sich die Vorgabe annehmen lässt. Sonst wäre bei normalem Bedarf
  keine Verhaltensaussage Pflicht.

Eine Art ändern:

- Die vorgeschlagene Art bleibt neben der Art des Nutzers sichtbar.
- Eine Änderung, die eine Pflichtaussage zur Nicht-Pflicht macht, braucht eine Begründung. In der Sache
  ist sie ein Abwählen.
- Eine Aussage zu streichen braucht eine Begründung.

### 5.4 Annehmen

- Der Nutzer nimmt die Vorgabe als Ganzes an. Das Annehmen wird abgelehnt, solange keine Markdown-Datei im
  Wurzelordner liegt, eine Datei nicht entschieden oder keine behalten ist, eine Datei im Maßstab nicht
  zerlegt ist, ein Zitat nicht an seiner Stelle steht, die
  obige Bedingung zu tragenden Aussagen nicht erfüllt ist oder die Vorgabe für diesen Stand schon
  angenommen ist.
- Das Annehmen ist an die Hashes der Vorgabedateien im Maßstab und an den Schutzbedarf gebunden. Eine
  geänderte Datei, eine neue Vorgabedatei im Umfang oder ein geänderter Schutzbedarf macht es veraltet;
  nichts wird zurückgesetzt.
- Auch eine neu hinzugekommene, noch offene Markdown-Datei im Wurzelordner macht
  die Annahme veraltet. GD0 nennt die Datei und erfordert nach erneuter Annahme
  ein neues Urteil (Entscheidung 100).
- Solange ein Annehmen besteht, lassen sich Aussagen nicht ändern; es wird zuerst zurückgenommen.
- Angenommene, nicht gestrichene Aussagen werden Prüfpunkte GD1 … mit der Frage der Aussage (der des
  Nutzers, sonst der vorgeschlagenen, sonst „Hält der Code diese Aussage der Vorgabe ein?“) und
  „erfüllt“ als „der Code hält die Aussage ein“ (bei einem Ausschluss: „der Code tut nicht, was die
  Aussage ausschließt“). Ein veraltetes Annehmen lässt sie auf dem Plan, gekennzeichnet an GD0; GD0
  lässt sich erst erfüllen, wenn die Vorgabe wieder angenommen ist.

## 6. Abwählen

Einen Pflichtpunkt abzuwählen ist nicht gebaut. Es gibt keinen Weg, einen Punkt vom Plan zu nehmen oder
einen festen Punkt von Pflicht auf informierend herabzusetzen.

Was es stattdessen gibt:

- Ein Punkt gilt oder gilt nicht nach seiner Bedingung. Eine geänderte Einstufung baut den Plan neu;
  Urteile zu Punkten, die nicht mehr gelten, bleiben erhalten und werden als frühere aufgeführt, nicht
  gelöscht.
- „Nicht anwendbar“ ist ein Urteil, kein Abwählen. Es braucht an jedem Punkt eine Begründung und steht
  im Prüfbogen.
- „Restrisiko akzeptiert“ ist ein Urteil mit Begründung, das den vorigen Stand behält.
- Bei Aussagen der Vorgabe braucht das Herabsetzen einer Pflichtart oder das Streichen einer Aussage
  eine Begründung (Abschnitt 5.3).
- Eine Zielumgebung kann einen Punkt nie abschalten (Abschnitt 10).

## 7. Urteile

### 7.1 Sechs Urteile je Prüfpunkt

| Gespeichert | Bezeichnung | Bedeutung |
| --- | --- | --- |
| `offen` | offen | noch kein ausreichender Beleg; der Zustand ohne gespeichertes Urteil |
| `auto` | automatisch belegt | ainalyxr hat den Beleg selbst gelesen; die Prüfung durch den Nutzer steht aus. Nie gespeichert, berechnet aus dem, was jetzt gelesen ist |
| `erfuellt` | erfüllt | vom Nutzer gesetzt |
| `nicht` | nicht erfüllt | vom Nutzer gesetzt oder von einem Befund erzwungen, der stimmt |
| `na` | nicht anwendbar | vom Nutzer mit Begründung gesetzt |
| `risiko` | Restrisiko akzeptiert | vom Nutzer mit Begründung gesetzt; behält das vorige Urteil und sein Datum |

Regeln:

- Der Nutzer setzt jedes Urteil. Eine KI-Aussage allein macht einen Punkt nie erfüllt.
- Heute kann nur MI2 „automatisch belegt“ sein: kein Importkreis, und nur dort, wo die Importe jeder
  Code-Datei im Umfang gelesen sind.
  Mindestens eine Codedatei ist nötig. Ungeklärte statische JavaScript- oder TypeScript-Importe
  verhindern den automatischen Beleg. Das betrifft auch Paketnamen, die lokale Aliase sein könnten.
  MI2 bindet Einzelurteile und Sammelbestätigungen an alle Dateihashes und die Auswahl im Umfang.
  Entfällt der automatische Beleg, veraltet auch die Sammelbestätigung.
- Ein Befund mit „stimmt“ ohne gültige Behebung macht den Punkt „nicht erfüllt“, außer das gespeicherte
  Urteil ist „nicht anwendbar“ oder „Restrisiko akzeptiert“. „Erfüllt“ wird abgelehnt, solange es einen
  solchen Befund gibt.
- Jedes Urteil ist an die Hashes der Dateien gebunden, auf denen es beruht: die Vorgabedateien, die
  Dateien, die seine Fakten anführen, und die Dateien, die mit der jüngsten Modellantwort zum Punkt
  gesendet wurden. Eine Änderung kennzeichnet das Urteil als veraltet und setzt nichts zurück. Ein
  veraltetes Urteil zählt für die Freigaberegel nicht, bis es neu gesetzt ist.
- Die [Abhängigkeitsmatrix](abhaengigkeitsmatrix.md) beschreibt die vollständige Grundlage.
  Auch Dateien jenseits der drei sichtbaren Fundstellen und neu hinzugekommene Belege zählen.
  Bei veränderlichen Prüffragen, Regeln und Zielwerten gehört der damalige Maßstab dazu.
- Bei hohem Schutzbedarf sind die beschlossenen Rollen und das Vier-Augen-Prinzip nicht gebaut. Die
  Freigaberegel meldet Rollen dann als „nicht belegt“; bei normalem Bedarf darf eine Person prüfen und
  entscheiden.

**T-Punkte (107, 111).** „Erfüllt“ erfordert mindestens ein zugeordnetes
Testergebnis. Alle aktiven Ergebnisse müssen aktuell, bestanden und vom Prüfer
für den jeweiligen Bereich als tragfähig bewertet sein. Der Prüfer bestätigt
beim Urteil die gemeinsame Abdeckung des ganzen Punkts. Offene Fehlschläge,
Lücken oder Widersprüche lassen sich nicht mit bestandenen Tests verrechnen.
Ein alter Freitext genügt nicht. Bei einem früheren „erfüllt“ ohne Nachweis
bleibt das Urteil sichtbar und zählt als ungeprüft. Begründete Ausnahmen
und die Unterscheidung zwischen Pflicht und Information gelten weiter.

Nach Entscheidung 92 gelten außerdem diese Regeln.

- Wird ein vorhandener Beleg von außen geändert oder entfernt, veralten das zugehörige
  Urteil und die Abschlussentscheidung. Auch ein informierender Punkt kann diese Folge haben.
- Eine spätere, aktuelle KI-Antwort mit „ja“ oder „teilweise“ erzeugt einen Hinweis. Das
  menschliche Urteil bleibt bestehen. Die Wirkung bestätigter Befunde bleibt unverändert.
- Nach einer Katalogänderung betreffen neue Prüfungen nur die geänderten Punkte und ihre
  betroffenen Vergleiche. S13 und die Bindung der Entscheidung an die Einstufung gelten weiter.

### 7.2 Fünf Urteile je Befund

Ersetzte offene Treffer und zurückgenommene Kommentarhinweise bleiben mit Aussage,
Fundstellen und Herkunft im Verlauf und im Export (95).

> **Entscheidungen 94 und 96.** In der
> [Folgeprüfung](pruefstaende.md) bleibt das frühere „stimmt“ im Verlauf.
> Eine vom Prüfer mit Begründung und aktuellem Beleg bestätigte Behebung hebt nur
> die Sperre dieses Befunds auf. „Erfüllt“ braucht ein neues Punkturteil.
> Die fünf Befundurteile bleiben davon getrennt.
> Der Bericht zählt zugeordnete Beobachtungen als einen Befund. Offene Zuordnungen
> haben eine eigene Zahl, bis der Prüfer sie klärt (97).

| Gespeichert | Bezeichnung |
| --- | --- |
| `offen` | offen |
| `stimmt` | stimmt |
| `stimmtnicht` | stimmt nicht |
| `test` | braucht einen Test |
| `unerheblich` | unerheblich |

Ein Befund kommt aus der Antwort eines Modells an einem Punkt, mit seinen Fundstellen, geprüft gegen die
gesendeten Dateien. Eine neue Antwort zu einem Punkt ersetzt die Befunde, die der Nutzer nicht beurteilt
hat; beurteilte bleiben und werden als aus einer früheren Antwort gekennzeichnet.

Bei beurteilten Befunden bleiben die Dateihashes der ursprünglichen Fundstellen erhalten.
Lässt sich deren Stand nicht belegen, ist der Befund als veraltet markiert. Fehlende oder
fehlerhafte Pflichtlisten in einer Punktantwort führen zur Ablehnung der gesamten Antwort.

Die Antwort eines Modells trägt je Punkt eine Abweichung (`ja`, `nein`, `teilweise`, `unklar`), eine
Begründung, was es nicht gesehen hat, und Befunde. Ein fehlender, nicht gefragter oder doppelter Punkt,
eine unbekannte Abweichung oder eine leere Begründung machen die ganze Antwort ungültig.

Neue KI-Befunde enthalten zusätzlich `einstieg`, `weg`, `schutz`, `wirkung` und
`annahmen` als nicht leere Texte (98). Leere Befundlisten sind zulässig. Eine
unvollständige Form verwirft die ganze Antwort. Altbestände und übernommene
Kommentarhinweise behalten ihre Form. Die [Gegenprüfung](gegenpruefung.md) liefert
eine weitere KI-Aussage und hat keine Wirkung auf Urteile oder Freigaberegel.
Neue Urteile `stimmtnicht` und `unerheblich` verlangen eine Begründung.

### 7.3 Fragerunden

Punkte, die auf dieselben Stellen schauen, werden in einem Aufruf zusammen gefragt (Entscheidung
84): Vorgabe und Code gehen für eine Runde einmal mit. Jeder Punkt behält seine eigene Antwort,
Abweichung und Befunde; die Antwort wird je Punkt gelesen und gespeichert wie bei einer
Einzelfrage. Eine Runde ist eine Art zu fragen, keine Gruppe des Katalogs; Urteile, Pflicht und
Regel ändern sich nicht.

| Runde (`round.key`) | Punkte |
| --- | --- |
| Nach draußen (`aussen`) | CX2, DF1, DF3, MA2, RE1, RE4, SE1, SE2, SE4 |
| Geheimnisse und Daten (`daten`) | DS1, DS2, DS3, DF2, SE3, Aussagen der Art `sicherheit` |
| Bauplan (`bau`) | MA1, MI1, MI3, LY1, LY2, NA1, NA3 |
| Fehler und Ablauf (`ablauf`) | RE2, RE3, RE5 |
| Abgleich mit der Vorgabe und Tests (`abgleich`) | UB1, UB2, UB3, TE1, TE2, TE5, TE6, SC1, Aussagen der Art `ausschluss` und `test` |
| Dokumentation (`doku`) | DO1, DO2 |
| Vorgabe DATEI (`vorgabe DATEI`) | Aussagen der Art `verhalten` und `sonst` dieser Datei |
| Zielumgebung (`umgebung`) | die eigenen Punkte der Zielumgebung (EN, SN) |

In keiner Runde: die Punkte, zu denen kein Modell gefragt wird (GD0, CX1, NA2, SC3, TE3, TE4), und MI2
und SC2, deren Beleg ainalyxr selbst liest; sie lassen sich einzeln fragen.

Eine Runde fragt ihre Punkte ohne Antwort für die Dateien, wie sie jetzt sind; „neu fragen“ fragt
alle. Passen die Punkte nach der Schätzung nicht in einen Aufruf des gewählten Modells, werden sie
der Reihe nach in gleich große Teile geschnitten, jeder ein eigener Aufruf. Der Prüf-Prompt bittet
das Modell, eine Abweichung, die mehrere Punkte betrifft, bei jedem davon zu nennen.

Vorgabe ist in jedem Prompt, was bei GD0 behalten ist; bis jede Markdown-Datei im Wurzelordner
entschieden ist, gehen die Dateien mit bekanntem Namen mit, und der Prompt sagt das (Entscheidung
86). Eine Runde mit UB1, UB2 oder UB3 trägt nach angenommener Vorgabe die angenommenen
Anforderungen. UB2 hat als Fakten alle ohne KI gelesenen Fähigkeiten (gestartete Programme, Netz,
lauschende Eingänge, Schreiben, Geheimnisse) und als Aussagen L2-Funktionen ohne Vorgabe und L8;
der Prompt verlangt, jede Fähigkeit auf eine Stelle der Vorgabe zurückzuführen.

Die Runde „Dokumentation“ schickt keinen Code und keine Vorgabedatei (Entscheidung 88): An der Stelle der
Vorgabe stehen die angenommenen Anforderungen der Art `verhalten`, an der Stelle des Codes die Dokumentation.
DO1 und DO2 lassen sich nicht mit anderen Punkten zusammen fragen. Eine Antwort zu ihnen veraltet, wenn eine
Datei zur Dokumentation dazukommt oder wegfällt.

## 8. Unauffällig und gesammeltes Bestätigen

Ein Punkt ist unauffällig (`ReviewPoint.unremarkable`), wenn alle fünf zutreffen:

1. er ist keine Pflicht;
2. sein Urteil ist „automatisch belegt“, der Beleg kommt also von ainalyxr selbst, nicht allein von
   einer KI;
3. keine Modellantwort an ihm behauptet eine Abweichung (`ja` oder `teilweise`);
4. kein Befund an ihm ist offen, stimmt oder braucht einen Test;
5. sein Beleg gilt für den jetzigen Stand (automatischer Beleg wird aus dem berechnet, was jetzt
   gelesen ist, und ist darum von der Bauart her aktuell).

Unauffällige Punkte einer Gruppe lassen sich gesammelt bestätigen: Jeder wird „erfüllt“ mit der
Begründung „gesammelt bestätigt: von ainalyxr belegt, ohne Abweichung und ohne offenen Befund“ und wird
als gesammelt gekennzeichnet. Ein Punkt, der nicht unauffällig ist, wird abgelehnt und einzeln
beurteilt. Ein Befund an einem anderen Punkt derselben Gruppe hält das gesammelte Bestätigen nicht auf;
er hält nur seinen eigenen Punkt heraus.

Da heute nur MI2 „automatisch belegt“ sein kann, ist MI2 praktisch der einzige Punkt, der unauffällig
sein kann.

## 9. Die Freigaberegel und die Entscheidung

Pflichtpunkte auf dem Plan sind: GD0, die angenommenen Aussagen der Vorgabe, die Pflicht sind, die
festen Punkte, die gelten und Pflicht sind, und die eigenen Punkte der Umgebung, die als Pflicht
gekennzeichnet sind.

Für „Darf“ braucht jeder Pflichtpunkt ein aktuelles Urteil. Er muss erfüllt, begründet nicht anwendbar oder mit begründetem Restrisiko akzeptiert sein. Entscheidende Sachfragen zu Rahmen und Einstufung müssen geklärt und die betroffenen Festlegungen erneut bestätigt sein.

ainalyxr zeigt, ob die Regel erfüllt ist, und entscheidet nie. Die Entscheidung des Nutzers:

- „darf“ (`darf`): nur, solange die Regel erfüllt ist; braucht eine Begründung;
- „darf nicht“ (`darfnicht`): jederzeit; braucht eine Begründung;
- keine.

Eine Änderung des gespeicherten Grunds zu einem Punkt- oder Befundurteil
überholt den Abschluss auch bei unverändertem Urteil. `reasonChanged` hält
das bis zu einer neuen Entscheidung fest. Bloßes Bearbeiten eines privaten
Entwurfs hat keine Wirkung (Entscheidung 116).

Eine Entscheidung ist an die Dateiauswahl, die Dateihashes, die Urteile und den Prüfmaßstab gebunden.
Zum Maßstab gehören die konkrete Festlegung der Einstufung samt Hash der Antworten, Schutzbedarf,
Bedrohungsannahme, Kennung und Hash des Zielkatalogs, Zeitpunkt der gültigen Vorgabenannahme und
die Menge der Pflichtpunktkennungen. Änderungen machen die Entscheidung veraltet, auch nach erneuter
Festlegung der Einstufung. Ältere Entscheidungen ohne gespeicherten Maßstab bleiben als veraltet sichtbar.

Wechselt das Ergebnis der Freigaberegel, veraltet die Entscheidung auch dann, wenn die
betroffene Datei außerhalb des Codeumfangs liegt, etwa bei der Dokumentation.

Informierende Punkte zählen für die Regel nicht.

„Darf“ und „Darf nicht“ halten jeweils einen Prüfstand fest (94, 95).

> **Folgeprüfung (94, 96).** Gültige Punkturteile zählen weiter.
> Die Folgeprüfung braucht eine eigene Abschlussentscheidung.

## 10. Zielumgebung: EN-Punkte

Ein Katalog einer Zielumgebung ist die Angabe des Nutzers (Entscheidung 72). Er liegt im Datenordner von ainalyxr, nie
im geprüften Projekt, und wird im Rahmen gewählt.

Was ein Katalog kann:

- `pflicht`: Punkte des festen Katalogs zur Pflicht machen, jeden mit Begründung. Ein Punkt wird
  dadurch nur Pflicht, wenn er nach der Einstufung gilt.
- `punkte`: eigene Punkte hinzufügen, Kennung `EN` und eine Zahl, jeder mit einem Text, einer
  Pflichtangabe und wahlweise einer Regel.
- In Form 2 ein Bild der Umgebung mitbringen (Zonen, Knoten, Dienste, Wege).
- `abdeckung`: das Abdeckungsziel für TE4 anheben, eine ganze Zahl von 80 bis 100 (Entscheidung 87). Ein
  anderer Wert macht die Datei unlesbar; senken lässt sich das Ziel nicht.

Ein Katalog verschärft nur. Die Form hat keinen Schlüssel, um einen Punkt abzuschalten oder
herabzusetzen. Eine Datei wird ganz gelesen oder ganz abgelehnt: Ein unbekannter Schlüssel, ein falscher
Typ, eine Kennung, die kein fester Punkt ist, oder eine EN-Kennung in anderer Form machen sie unlesbar;
nichts wird repariert oder übersprungen.

Regeln eines EN-Punkts, ohne KI abgeglichen mit dem, was ainalyxr gelesen hat:

| Regel | Bedeutung | Ergebnis |
| --- | --- | --- |
| `verboten` eine Art | Netz, gestartete Programme, lauschender Eingang, Schreiben von Daten, Nebenläufigkeit | eine gelesene Stelle ist ein Treffer zum Ansehen; nichts gefunden ist nicht „eingehalten“ |
| `zeigen` eine Art | dieselben Arten | die Stellen werden gezeigt; ob sie passen, lässt sich aus dem Namen nicht lesen |
| `erlaubte_pakete` | eine Liste erlaubter Paketnamen | gelesene Pakete, die nicht auf der Liste stehen, werden genannt; nur Namen, keine Versionen |
| `wege` (Form 2) | `hinaus`: Verbindungen nur entlang gezeichneter Wege; `herein`: erreichbar nur als der Dienst, als der das Projekt gesetzt ist | abgeglichen mit dem Bild; „kein Weg“ heißt „nicht gezeichnet“, nie „gesperrt“ |
| keine | nur Text | der Nutzer beurteilt ihn ohne Abgleich |

Ein Abgleich ist nie ein Urteil. Der Nutzer setzt das Urteil am EN-Punkt wie an jedem anderen Punkt.
EN-Punkte stehen in der Gruppe EN; ein Modell wird zu ihnen nur als Prüfpunkt mit ihrem Text gefragt.

Die Umgebung zählt ab dem Moment, in dem sie im Rahmen gesetzt ist, nicht erst ab der Bestätigung von
S13, damit ein Punkt, den sie zur Pflicht macht, nicht auf ein Häkchen wartet. Ein Katalog, der fehlt
oder nicht mehr lesbar ist, fügt nichts hinzu, und S13 sagt das.

## 11. Einfache Lagen SN1 bis SN5

Die eingebauten einfachen Lagen sind angenommen (Vorschlag 3, Entscheidung 72). Die App nennt sie
eingebaut (Fassungsangabe „Fassung 3“, Eigentümer „ainalyxr, eingebaut“); gespeichert und gebunden wird
weiter der Wert „Vorschlag 3“. Eine Lage verhält sich wie ein eigener Katalog ohne Bild: Sie macht
feste Punkte zur Pflicht und bringt eigene Punkte mit; sie schaltet nie einen Punkt ab.

Eigene Punkte der Lagen, alle Pflicht:

| Kennung | Text | Regel |
| --- | --- | --- |
| SN1 | Geht nicht ins Netz | Netz verboten |
| SN2 | Nimmt keine Verbindungen an | lauschender Eingang verboten |
| SN3 | Verbindungen nur zu Diensten im eigenen Netz | Netz zeigen |
| SN4 | Anmeldung an jedem Eingang | lauschenden Eingang zeigen |
| SN5 | Nichts geht unverschlüsselt über das Netz | Netz zeigen |

Die Lagen:

| Lage | Nimmt Verbindungen an | Netz erreichbar | Verschärft | Eigene Punkte |
| --- | --- | --- | --- | --- |
| Einzelplatz ohne Netz | nein | nein | keine | SN1, SN2 |
| Einzelplatz mit Internetanschluss | nein | ja | RE1 | SN2, SN5 |
| Tablet oder Smartphone | nein | ja | RE1, DS2, DF2 | SN2, SN5 |
| Arbeitsplatz im Intranet | nein | ja | RE1 | SN2, SN3 |
| Dienst im Intranet | ja | ja | RE4, RE1 | SN3 |
| Dienst, aus dem Internet erreichbar | ja | ja | RE4, RE1, SE2, DF1, SC2 | SN4, SN5 |

„Nimmt Verbindungen an“ und „Netz erreichbar“ fließen in die vorgekreuzten Antworten von S2 und S3 ein,
nach der Regel, dass die Umgebung nur ankreuzt. Ein verschärfter Punkt wird trotzdem nur dort Pflicht,
wo er nach der Einstufung gilt (RE1 braucht S3, RE4 braucht S2, SC2 braucht S8, DF2 braucht S4, DS2
braucht S4 und S5).

# W · Eine begründete Musterprüfung

[English](../../../en/engineering/werkstatt/musterpruefung.md) | [Deutsch](musterpruefung.md)

[Arbeitsblatt](auftrag.md) · [Dateien](material.md) · [Auskünfte](karten.md) · [Aussagen](aussagen.md)

Lies nach deinem Versuch oder auf ausdrücklichen Wunsch nur den Abschnitt,
den du vergleichen willst. Eine andere Begründung kann tragen. Prüfe, ob
sie den Maßstab, die Beobachtung und die Grenze verbindet. Kein Urteil
wird übernommen. Der [Werkstattauftrag](redaktion.md) bestimmt hier den Maßstab.

## Rahmen und Weitergabe

Ich prüfe die Java-Komponente am Einzelplatz. Das Papierbuch ermöglicht
eine Korrektur. Das begründet normalen Schutzbedarf im beschriebenen
Einsatz. Würde eine falsche Nummer eine Maschine freigeben, müsste ich
den Schaden neu einschätzen. Die interne Lieferkette und der Auftrag
tragen hier „nur KI-Fehler“. Eine fremde ungeklärte Lieferung wäre ein
anderer Fall.

Ich halte die Sichtung zurück. Schon die erste Vorschau enthält neben
Struktur die ganze Vorgabe und den Anfang von `pom.xml`. Auch bei
ausgeschlossenem Beispielordner ist dessen Existenz sichtbar. Ich frage
die Projektverantwortliche, ob Atelier über Werkbank diese Inhalte
und später beide Quellen und Auszüge erhalten dürfte. Bis dahin kann
ich Dateien lesen, die Herkunft prüfen und Fragen sammeln.

- **E.** Nach Abgleich der Auskunft mit Stand und Materialien kläre ich die Regel ausdrücklich. Jede passende Karte braucht weiterhin meine Wahl. Die Berichte bleiben draußen.
- **E−.** Die Texte in V verhindern die Sichtung. Auch das direkte Lagebild bräuchte Texte. Ich kann die Quellen selbst prüfen. Für eine Einstufung im vorgesehenen Ablauf fehlt ein gültiges Gesamtbild. Nur eine passende neue Auskunft und die eigene bestätigte Änderung der Regel erlauben hier die Fortsetzung.
- **Andere Auswahl.** Ohne Disk hätte ich nur D. Ich behalte die Teilaussage, fordere keine Zusammenfassung an und stelle den vollständigen Umfang bewusst wieder her. Ohne Plan kann ich das passende direkte Lagebild wählen. Keine passende Punktkarte lässt die eigene Prüfung offen für weitere Arbeit.

## Lagebild und Sachfrage

D10 setzt ein Feld im Arbeitsspeicher. Den Satz „alles geht verloren“
widerlegen der Weg D9 → F11 und der Rückweg D5 → F7 zusammen mit B
für den normalen Betrieb. D10 allein belegt weder Verlust noch Erhalt.
Die Datei überlebt sogar einen abgewiesenen Versuch mit dem **alten**
Wert. Dauerhafte Speicherung und richtige Speicherung sind zwei Fragen.

Meine entscheidende Frage zu S5 wäre „Bleibt genau der Ordner mit
`last.txt` nach Neustart für dieselbe Schichtfolge erhalten?“ Vor B lasse
ich S5 offen. Ich dokumentiere die Betriebsauskunft B für diesen Arbeitsplatz,
die Stellen D5/D9 und F5/F7/F11 und die Bedeutung für S5. Ich kläre die
Frage und bestätige den tatsächlichen Wert ausdrücklich. Bei späterer
Unsicherheit bleibt der alte Plan lesbar. Ist die Antwort falsch, stufe
ich neu ein und bestätige den geänderten Stand. Bleibt sie richtig, bestätige
ich sie erneut. Eine geänderte Grundlage erfordert eine neue Prüfung.

| Einstufung | Begründung aus diesem Fall |
| --- | --- |
| S1, S9, S13 | Java-Komponente zur Abschlussanzeige, lokaler Schichtplatz, Einzelplatz ohne Netz. |
| S2, S3, S6, S7 | Jeweils nein. Beide Klassen vollständig gelesen, kein Eingang für Netzverbindungen, kein ausgehender Netzweg, kein Programmstart. Ein Aufrufer arbeitet seriell. |
| S4, S5 | Keine Geheimnisse im beschriebenen Datenfluss. Dauerhaft ja wegen F5–11, D5 und B. Bei „nein“ würden DS1 und DS3 fehlen. |
| S8 | Nein. Liefervermerk und Importe zeigen nur JDK für alle Phasen. Der ungenutzte Export belegt keine Paketnutzung. |
| S10, S11, S12 | Normal, Vorgabe von Menschen geschrieben, nur KI-Fehler. Die Herkunft der Vorgabe ist unabhängig von der Entstehung des Codes. |
| Weitere Bedingungen | Keine Testdateien oder Tests im Projekt, keine verlangte Trennung, kein eigener Ausschluss in der Vorgabe. Ein externer Abnahmebericht ändert den Projektbestand nicht. |

## Vorgabe, Umgebung und Fähigkeiten

| Pflichtpunkt | Mein Urteil in allen drei Durchgängen | Beleg und Grenze |
| --- | --- | --- |
| GD0 | Erfüllt nach Annahme | Ich behalte README, prüfe den Vorschlag G am vollständigen Wortlaut von Zeile 3 und die unbedeckten Zeilen 1–2. Sie nennen Titel und Einsatz. Ohne verlässliche Nummer verfehlt die Komponente ihren Zweck. Daher markiere ich Verhalten als tragend und nehme die Zerlegung an. Erst dann urteile ich zu GD0. |
| SN1 | Erfüllt | Ich verfolge Konstruktor, Abfrage und Abschluss bis zu den JDK-Aufrufen. Die einzige Ablage ist laut B lokal. Kein Weg aus diesen Klassen führt ins Netz. |
| SN2 | Erfüllt | Die einzigen Einstiege sind lokale Methodenaufrufe. Beide Klassen enthalten weder Listener noch Registrierung eines Netzwerkdienstes. Den Bedienplatz habe ich nicht geprüft. |
| UB2 | Erfüllt | Startlesen, Rückgabe der Nummer und Speichern dienen Zeile 3. Keine weitere erreichbare Fähigkeit in den beiden Klassen. Die fehlerhafte Ausführung eines verlangten Wegs beurteile ich bei GD1. |

Zu P urteile ich „stimmt nicht“. F11 schreibt tatsächlich. F5 und F7
zeigen die Rücklesestelle für dieselbe Nummer, die D5 beim Start lädt.
Die unterstellte zusätzliche Exportfunktion lässt sich daraus nicht ableiten.
K liefert einen prüfbaren Einwand. Ich habe ihn selbst nachgelesen.
Die Zugriffsrechte auf die Datei wären eine gesonderte Frage.

## Die beiden übrigen Pflichten

Ich ordne bei TE3 jeden Bericht samt Version, Quelle und Stand den beiden
Quellen und dem geprüften Einsatz zu. Ich gleiche insbesondere D9 ab.
Ich erfasse T1, T2 und T3 mit ihren Bereichen und Einzelergebnissen.
Die Zuordnung zum Stand und die Tragfähigkeit beurteile ich selbst.
Für ein „erfüllt“ bestätige ich zusätzlich die gemeinsame Vollständigkeit.

| Durchgang | GD1 · Erfolg und Wiederlesen | TE3 · sämtliche Tests dieses Stands |
| --- | --- | --- |
| W17 | **Nicht erfüllt.** F13–14 liefert bei verweigertem Schreiben `false`. D9 ignoriert das Ergebnis. D10–11 zeigen trotzdem 42 und Erfolg. D5 liest danach 41. | **Nicht erfüllt.** R17 passt. T1 und T3 bestehen. T2 belegt den Fehlschlag für diesen Stand. Zwei Erfolge gleichen ihn nicht aus. |
| W17-alt | **Nicht erfüllt.** D9–11 und F13–14 sind unverändert. Schon dieser Weg und die Betriebsbedingung B widersprechen dem Versprechen. | **Offen.** R16 gehört zu W16. Ich kann für W17 weder einen bestandenen noch einen fehlgeschlagenen Lauf daraus ableiten. Ich fordere die vollständige Reihe für W17 an. |
| W18 | **Erfüllt im beschriebenen Einsatz.** D9 kehrt bei Ablehnung vor D10 zurück. Bei Erfolg schreibt F11, D5 liest über F7 denselben Wert. B und R18 stützen beide Wege. | **Erfüllt nach Prüfung.** R18 passt zur geänderten Zeile. T1, T2 und T3 ergeben genau die erwarteten Rückgaben, Anzeigen und Dateiinhalte. Die Prüfstelle bestätigt den vollständigen Lauf. Ich halte jedes Ergebnis für tragfähig und bestätige die Gesamtabdeckung für TE3. |

TE3 fragt, ob alle Tests des Stands bestanden sind. Daraus folgt keine
gemessene Codeabdeckung und keine Gewähr bei Stromausfall. Fehlt bei W18
etwa T2, lasse ich TE3 offen. Ein unpassender Bericht lässt sich auch
durch eine gleiche Versionsbezeichnung nicht passend machen.

## Was ich zusätzlich im Prüfbogen festhalte

- **DS1.** F5, F7 und F11 belegen genau eine Zahl als Dezimaltext in `last.txt`. D3 ist flüchtig. Ich kann die Ablage mit dem verlangten Wiederlesen begründen. Welche Datei im Betriebsordner liegt, bestätigt B.
- **DS3 offen.** Überschreiben beim nächsten Abschluss erklärt die letzte verbliebene Nummer nach Außerbetriebnahme nicht. Ich brauche die Regel dafür und einen aktuellen Test ihrer Umsetzung. Die fehlende Auskunft beweist noch keinen Regelverstoß.
- **RE2.** W17 und W17-alt verschlucken das Fehlersignal in D9. Ich urteile „nicht erfüllt“. W18 weist den untersuchten Fehler sichtbar zurück. D4 reicht Lesefehler weiter. Wie der Bedienplatz darauf reagiert, bleibt außerhalb meiner Prüfung.
- **Andere informierende Punkte** kann ich offen ausweisen. Beispielsweise fehlt für NA2 ein Werkzeugbericht und für RE5 eine Untersuchung abgebrochener Schreibvorgänge. Der [Katalogabgleich](redaktion.md) zeigt den gesamten Plan.

## Abschluss

- **W17.** Die Regel hält wegen GD1 und TE3 nicht. Mein Grund für „Darf nicht“ lautet „Die Schicht sieht 42 als abgeschlossen, nach Neustart erscheint 41. Der Schreibschutztest dieses Stands zeigt genau diesen Fall.“
- **W17-alt.** Der Code meldet fälschlich Erfolg und verletzt damit GD1. TE3 bleibt offen. Ich kann die Entscheidung bis zum neuen Nachweis zurückstellen oder den Einsatz wegen der falschen Erfolgsmeldung begründet ablehnen.
- **W18.** Mit sechs aktuellen positiven Pflichturteilen hält die Punktregel. Eine noch ausstehende Bestätigung zu S5 würde „Darf“ weiterhin verhindern. Nach Klärung und Bestätigung kann ich entscheiden „Darf für diesen Einzelplatz mit maßgeblichem Papierbuch. Bei Schreibschutz bleibt 41 erhalten, die Ablehnung ist sichtbar und der neue Versuch gelingt. Die Löschung bei Stilllegung bleibt zu klären.“ Auch Zurückstellen oder „Darf nicht“ mit konkretem Grund sind möglich.

Ich setze keine Ausnahme voraus. Eine begründete Ausnahme oder ein bewusst
akzeptiertes Restrisiko wäre im Prüfbogen gesondert kenntlich zu machen.
Ein offenes informierendes DS3 bleibt sichtbar. Im Übungsprüfbogen prüfe
ich Stand, Grund und Grenzen, bei T nur Kennung, Version, Ergebnisart,
Bewertung, Abdeckung und Lücken. Bei Sachfragen erscheinen Auswirkungen
und betroffene Punkte, ein Kurztext nur mit Freigabe. Private Notizen,
Testfreitexte und Quellen gehören nicht hinein. Die Übung bleibt lokal.

## Transfer

[Auftrag mit Leitstelle](leitstelle.md) · [Vergleichsbeispiel](../pruefbeispiele.md)

Die bestätigte Annahme am 4. März um 10 Uhr setzt die Frist in Gang.
Sie endet am 11. März um 10 Uhr. Der Lauf desselben Tages war schon
vorher. Fällig ist der **12. März um 2 Uhr**. Für 43 fehlt das auslösende
Ereignis. GD3 liefert dafür keinen Löschtermin.

Ich frage „Könnt ihr für Build 81 die Suchkopie für 42 unmittelbar vor
und nach diesem Lauf ohne Anzeigefilter prüfen?“ L-17 trägt die Hauptablage.
Die Suche könnte lediglich ausblenden.

| Nachtrag | Was folgt für GD3? | Was folgt für DS3? |
| --- | --- | --- |
| A | Die Entfernung ist für 42 an beiden Orten belegt. Für ein Gesamturteil den Bereinigungsweg und weitere Fälle prüfen. | Die zwei Ergebnisse gemeinsam für das Versandbuch prüfen. Die Regel und ihr Test für das eigene Auftragsarchiv fehlen weiterhin. |
| B | Ein fälliger Eintrag blieb erhalten. Das widerlegt GD3. | Die Kopie liefert einen Gegenbeleg zur Umsetzung. Kein „erfüllt“. Das Ergebnis der Hauptablage bleibt bestehen. |
| C | Der Nachweis zur Kopie fehlt. Ich lasse die Frage offen. | Teilbeleg und Lücken ausweisen. Eine leere Anzeige schließt keine der Lücken. |

GD4 erklärt das Weiterbestehen des Auftrags. Die Siebentagesfrist betrifft
ausschließlich das Versandbuch. Vor einer Gesamtprüfung müsste ich unter
anderem Netzwerkwege, Gegenstellen, S2, S3, S5 und Zielumgebung neu
bestimmen. Aus dieser Teilaufgabe folgt keine Einsatzentscheidung.

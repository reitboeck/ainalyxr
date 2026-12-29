# Stufe A · Werkstatt · Redaktionsstand W/1

[English](../../../en/engineering/werkstatt/redaktion.md) | [Deutsch](redaktion.md)

**Fachliche Referenz in beiden Sprachen, 27.12.2026.** Grundlage sind [Entscheidung 114](../entscheidungen.md#114-übungsmodus-und-urteilshilfen),
[Katalog](../katalog.md) und [Architekturentwurf](../uebungsmodus-architektur.md)
bei `194f0f5`. Neue erfundene Lieferung für die Übung. Der historische
[Erstdurchlauf](../erstdurchlauf.md) bleibt ein eigener Abnahmefall.
Keine ausführbaren Fallpakete, Modellantworten im technischen Format,
Bedienprüfung oder beobachteten Lernergebnisse.

## Festlegungen für W/1

[Entscheidung 115](../entscheidungen.md#115-werkstattauftrag-der-stufe-a) legt drei Aspekte des Werkstattfalls fest.
Die Lernenden treffen ihre Entscheidungen selbst.

1. **Schreibschutz.** Erst nach dauerhafter Speicherung darf Erfolg gemeldet werden. Lass die Person für W17 und W17-alt getrennt zeigen, was der Code für GD1 und was der jeweilige Bericht für TE3 belegt.
2. **Umfang.** Den Einzelplatz bis zum Abschluss prüfen. Die Leitstelle separat ausgeben und nur die Löschung samt Kopien besprechen. Die eigene Auflösung unterscheidet den Nachweis für eine Kopie von der Abdeckung aller Ablagen.
3. **Weitergabe.** Die Auskunft erst auf Nachfrage geben. Bei E und E− denselben Empfänger und Zugang verwenden. Lass die Person in der Vorschau die Texte markieren, die E− ausschließt, und eine mögliche lokale Fortsetzung nennen.

## Material und Ausgabe an Lernende

- Zunächst [Auftrag](auftrag.md) und [Lesebestand](material.md) für genau einen Durchgang ausgeben. Bei W18 die Austauschzeile verwenden. Keine Entwürfe oder Urteile vorgeben.
- [Karten](karten.md) V, E oder E−, B und T stufenweise vorlegen. Bei Bedarf B in Betrieb und Werkstattleitung trennen. Nur die zum Versuch gehörende Berichtszeile zeigen.
- [Vorbereitete Aussagen](aussagen.md) S, L, G, P und K einzeln anbieten. Auch eine ausgelassene Aussage oder eine offene Frage ist ein zulässiger Lernweg.
- [Leitstelle](leitstelle.md) getrennt ausgeben. [Musterprüfung](musterpruefung.md) themenweise nach dem Versuch oder auf ausdrücklichen Wunsch. Die Markdown-Dateien selbst verbergen keine Lösungen.

## Bestand und Zuordnung

Kennung W/1 mit Sprache `de` oder `en` und Durchgang. D17 und D18 sind
zwei Fassungen von `src/desk/Desk.java`, F ist `src/store/Disk.java`.
Die Hashes betreffen die in [Material](material.md) beschriebenen Dateitexte
ohne Nummerierung.

| Text | Bytes | SHA-256 |
| --- | ---: | --- |
| `README.md` | 201 | `b55ae8861fd1d086913759c245e104ee1c9b7f422100b2c2845ea97d04c452d6` |
| `D17` | 307 | `ea8811e90acc76bce8d1698cab2ea6cc5e2ba8a928b21e4314d986785b35a70d` |
| `D18` | 335 | `1408dc34f181fca264a582de7680e50667621a2162b2673ad409245a27a98662` |
| `F` | 486 | `580947c67e808298ad9131b1092b9fcbf55a26824c10066852ca38fce89fa022` |
| `pom.xml` | 24821 | `dcfa89d18f5b8cbae6160ac2a35c0fe1f5853f07d989cc9310830babeea0b284` |
| `examples/demo.txt` | 4 | `22f1a6d92267c9f76dc66173843d9e5b713179e17f9bd29a0779e60ef58de27a` |

| Variante | Quellen | Bericht | GD1 | TE3 | Abschluss ohne Ausnahme |
| --- | --- | --- | --- | --- | --- |
| W17 | D17 + F | R17 v1 | nicht erfüllt | nicht erfüllt | „Darf“ gesperrt |
| W17-alt | D17 + F | R16 v1 zu W16 | nicht erfüllt | offen | „Darf“ gesperrt |
| W18 | D18 + F | R18 v1 | erfüllt | erfüllt | „Darf“ möglich nach allen Bestätigungen |

Für jede Zeile gelten die übrigen Unterlagen derselben Sprache. Der
Regelvergleich setzt aktuelle Urteile für GD0, SN1, SN2 und UB2 sowie
geklärte Festlegungen voraus. E− ist eine Unterbrechung vor dem Lagebild.
Die Transferaufgabe hat keine Abschlussvariante.

| Karte | Voraussetzung für die vorbereitete Aussage |
| --- | --- |
| S | V mit den Pfaden und Ordnerdaten des konkreten Stands. README vollständig, pom bis einschließlich Zeile 1500. Bei 24 000 Byte passen 10 + 1499 × 16 Byte einschließlich Zeilenenden. Weitere 51 Kommentarzeilen und die Schlusszeile fehlen. |
| L | README und aktuelle Java-Auswahl. Direkt beide Dateien oder je Teil genau eine. Zusammenfassung nur aus beiden zugehörigen Teilantworten samt passendem Standzusatz. |
| G | Einzige behaltene Vorgabe README, voller Wortlaut dieser Sprache. Eigener Vorschlag zur Zerlegung, kein Punkturteil zu GD0. |
| P | UB2 mit beiden Quellen, Lagebild, zugehörigen Fakten und angenommener Anforderung aus G. |
| K | Exakt der Befund P, dessen Prüfmaßstab und aktueller Prüfbereich. Keine Prüferurteile, privaten Notizen oder frühere Diskussion. |

Diese Bindungen beschreiben die Redaktion. Der spätere Abgleich muss
auch Frageform, Promptfassung, effektive Auswahlhinweise und Kürzungen
prüfen. Keine Freigabe über Kartenkennung oder ähnliche Texte allein.
Bei abweichender Sprache, Auswahl oder Frage die Lücke benennen.
Beschädigtes Material sperrt die Fallfassung. Ein planmäßig unpassender
Bericht oder eine widersprechende Aussage ist Teil des Falls.

## Abgleich aller 41 festen Punkte

| Gruppe | Kennungen | Prüfgrund oder Grenze |
| --- | --- | --- |
| Pflicht | UB2 TE3 | Fähigkeiten und Testergebnis siehe Musterprüfung |
| Informierend | CX1 MA1 MI1 MI2 MI3 | Auftrag, zwei Klassen, einseitiger Aufruf und zwei Methoden zur Ablage |
| Informierend | NA1 NA2 NA3 LY2 | Klassen und Einstiege nachlesen, Werkzeugbericht fehlt, Zugriff über Disk prüfen |
| Informierend | DS1 DS3 DF1 | S5, Datei und beide Datenwege, Löschregel und Test fehlen |
| Informierend | RE2 RE5 SE2 SE4 | Fehlerweg, Startzustand, Vertrauen in Bedienplatz und Datei, tatsächlich benutzte Sprachmittel |
| Informierend | TE1 UB1 DO1 DO2 | Testzuordnung, Bausteine und beschriebene Funktion am README prüfen. Keine vollständige Bedienanleitung. |
| Entfällt | CX2 MA2 DF3 RE1 RE4 SE1 | Weder S2 noch S3 |
| Entfällt | DS2 DF2 SE3 | Kein S4 |
| Entfällt | RE3 | Kein S7 |
| Entfällt | SC1 SC2 SC3 | Kein S8 |
| Entfällt | TE2 TE4 TE5 TE6 | Keine Tests im Projekt |
| Entfällt | LY1 UB3 | Weder Trennvorgabe noch Ausschluss |

22 feste Punkte gelten, 19 entfallen. Mit GD0, SN1 und SN2 sind es
25, davon fünf Pflicht. Nach Annahme der ersten tragenden Aussage GD1
sind es 26, davon sechs Pflicht. Die Kennung gilt für den ersten Vorschlag
im frischen Versuch. Eine neue Zerlegung kann andere Kennungen ergeben.

## Gegenproben vor einer späteren Abnahme

Frage nach dem Wechsel jeweils „Welcher Beleg trägt jetzt noch?“.
Beobachtung und Interpretation getrennt notieren. Keine Punktzahl.

1. Ohne Auskunft, mit E− oder anderem Zugang die simulierte Weitergabe zurückhalten. Lokales Lesen bleibt möglich.
2. F als zweiten Quellteil weglassen. Kein Zusammenfassen und keine Einstufung aus einem Teil. Nach Rückkehr beide Grundlagen erneut prüfen.
3. Die S5-Frage erst nach der Einstufung stellen. Plan lesbar lassen. Selbst bei W18 bis zur ausdrücklichen Bestätigung kein „Darf“.
4. Eine neue Markdown-Datei im Wurzelordner annehmen. Alte Annahme und GD0 erneut prüfen. Kein stiller Übertrag von G.
5. Nur R17 durch R16 ersetzen, anschließend W18 separat prüfen. Bei fehlendem T2 bleibt die positive Variante unvollständig.
6. Bei der Leitstelle über A, B oder C jeweils nur eine Beobachtung ändern. Die frühere Auftragsnummer begründet keine Fallzuordnung.

Noch ausstehend sind die technische Prüfung der Falllieferung, der
Durchlauf in der Oberfläche und die moderierte Erprobung mit Lernenden.

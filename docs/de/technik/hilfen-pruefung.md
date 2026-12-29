# Fachlich-didaktische Gegenprüfung der Hilfethemen

[English](../../en/engineering/hilfen-pruefung.md) | [Deutsch](hilfen-pruefung.md)

**Interne redaktionelle Prüfung vom 26.12.2026** auf Grundlage von `1bb0e20`.
Die Tabelle hält den Prüfmaßstab und eine Gegenfrage für jedes Thema nach der
Überarbeitung fest. Sie enthält keine Antworten oder Beobachtungen von
Testpersonen. Die unabhängige fachliche Gegenlese und die
[moderierte Erprobung](erprobung.md) stehen aus.

## Vorgehen

Die [Kurzfälle](../../../apps/ui/src/app/i18n/de/guides.ts) und die fünf
[Werkstattbeispiele](pruefbeispiele.md) wurden in beiden Sprachen mit dem
[Katalog](katalog.md), den [Entscheidungen](entscheidungen.md) und dem
[Lehrkonzept](pruefunterstuetzung.md) verglichen. Ausgangspunkt war jeweils
eine Person, die Code lesen kann und das Fachgebiet erst kennenlernt.

1. Deckt die Erklärung das ganze Kriterium ab? Trennt sie die Beispielannahme von der Projektvorgabe?
2. Welche Beobachtung unterscheidet die Varianten? Welche zweite Erklärung passt zu derselben Anzeige?
3. Kann der Leser den Weg im Projekt finden und die Grenzen von Fundstelle, KI-Aussage und externem Beleg benennen?
4. Prüft die neue Aufgabe dieselbe Fähigkeit? Lässt ihre Auflösung fehlende Tatsachen offen?

## Wichtige Korrekturen

- Im Beispiel standen mehrere unabhängige Forderungen unter GD2 und GD3. Nun lassen sich Zustellung, Speicherung, sichtbare Ungewissheit, Protokollierung und Entfernung einzeln beurteilen. In Aufgabe A3 schlägt die KI eine Gewichtung im Text vor. Die Markierung setzt der Prüfer.
- L-17 ließ zwischen zwei Beobachtungen fast einen Tag offen. Auch eine vorzeitige Entfernung hätte dazu gepasst. Der erfundene Bericht benennt jetzt Ausgangszustand, Löschlauf und ungefilterte Nachprüfung.
- Unter anderem fehlten bei MA1 die Bauform ohne Vorgabe, bei NA1 die Klassen und bei TE1 prüfbare Aussagen außerhalb des Verhaltens. NA3 wechselte in der Übung von Nutzung zu Bedarf.
- Die elf T-Hilfen erklären die gemeinsame Beurteilung externer Ergebnisse. Hinweise zu SC1 bis SC3 berücksichtigen nach Rücksprache auch tatsächlich genutzte Entwicklungs-, Build- und Testpakete. Die App bestimmt diese Nutzung nicht automatisch.

## Prüfmatrix

| Thema | Worauf es ankommt | Gegenfrage für die weitere Prüfung |
| --- | --- | --- |
| GD0 | Auftrag in unabhängige Aussagen zerlegen | Speicherung kann gelingen, während die Meldung ausbleibt. Wer beurteilt die Folgen? |
| GD | Konkrete Aussage prüfen, auch Verbote | Welche Quittung trägt „angenommen“, wenn schon beim Einreihen „gesendet“ erscheint? |
| EN | Art und Reichweite der Umgebungsregel beachten | Ein im Bild fehlender Weg kann offen sein. Welche Zuordnung gilt am Einsatzort? |
| CX1 | Beschreibung aller Benutzer und Nachbarn prüfen | Wo ist der nächtliche Zulieferer neben dem Team genannt? |
| CX2 | Beschriebene und gebaute Verbindungen in beide Richtungen vergleichen | Was zeigt der Code zu einer in L8 fehlenden Statusabfrage? |
| MA1 | Bauform auch ohne vorgegebenes Muster benennen | Was trennt zwei Programme, die aus derselben Datei starten? |
| MA2 | Kopplung am Auftrag messen | Wie lange trägt die Warteschlange einen Ausfall und was ist vereinbart? |
| MI1 | Pro Baustein eine erkennbare Aufgabe suchen | Erklärt ein gemeinsamer Zweck alle zehn Formate und die Preisregel? |
| MI2 | Dateien den Bausteinen zuordnen | Welche Abhängigkeit führt über die Grenze zurück? Eine Antwort im Ablauf reicht nicht. |
| MI3 | Umfang und Inhalt der Schnittstelle betrachten | Was muss sich beim Aufrufer ändern, wenn die interne Speicherung wechselt? |
| NA1 | Funktion und Klasse beurteilen | Sind die kurzen Methoden der Klasse für voneinander unabhängige Regeln zuständig? |
| NA2 | Aussagekraft eines externen Berichts abgrenzen | Welche Dateien und Regeln fehlen trotz leerer Trefferliste? |
| NA3 | Nutzung und Bedarf unterscheiden | Was belegt ein tatsächlicher Aufruf aus einem Test über die Nutzung im Produkt? |
| LY1 | Vorgeschriebene Grenze genau lesen | Erfasst die Regel für Änderungen auch reines Lesen? |
| LY2 | Zugesagte Schnittstelle mit Zugriff vergleichen | Gehört die technisch erreichbare Testhilfe zum vereinbarten Zugang? |
| DS1 | Auch reine Schreibwege und Kopien erfassen | Was bleibt im Protokoll nach dem Beenden und welche Vorgabe deckt es? |
| DS2 | Speicherform und Zugriffsrechte getrennt prüfen | Was zeigt eine maskierte Anzeige über den Inhalt der Sicherung? |
| DS3 | Fristbeginn und tatsächliche Entfernung je Kopie prüfen | Wie unterscheidet der Bericht eine zu frühe Entfernung vom vorgesehenen Lauf? |
| DF1 | Von jedem Eingang bis zum Ziel verfolgen | Welche Daten gehen vor der Zusammenfassung nach außen? |
| DF2 | Vorgesehenen Weg mit allen Ausgaben vergleichen | Wann entstand die Diagnosekopie im Verhältnis zur Bereinigung? |
| DF3 | Form und Größe vor der ersten Nutzung prüfen | Zeigt ein externer Test den Prüfzeitpunkt auch beim Import? |
| RE1 | Ausfall, fehlende Antwort und Ablehnung trennen | Was belegt V-12 nach der Ablehnung noch nicht? |
| RE2 | Fehler bis zur Folgeentscheidung verfolgen | Kann der Aufrufer einen Lesefehler vom leeren Ergebnis unterscheiden? |
| RE3 | Schutz der gemeinsamen Änderung prüfen | Was geschieht, wenn Zeitgeber und Benutzer gleichzeitig speichern? |
| RE4 | Grenzen für Größe, Verbindungen und Zeit prüfen | Wie lange kann die gesamte Folge kurzer Versuche dauern? |
| RE5 | Auch unterbrochenen Start und Wiederaufnahme prüfen | Was wird aus offenen Aufträgen, wenn der Dienst zu früh bereit meldet? |
| SE1 | Verlangte Rechte an jedem Eingang prüfen | Wo wird der Sammelimport auf die erlaubten Teams beschränkt? |
| SE2 | Vertrauen bei jedem Übergang begründen | Wer bestätigt die Berechtigung bei einem nächtlichen Dateiimport? |
| SE3 | Transport, Zufallsquelle und Vergleich getrennt betrachten | Welche Zusicherung gilt für die tatsächlich eingesetzten Verfahren und Teilstrecken? |
| SE4 | Fundstelle, Auswertung und Schutz auseinanderhalten | Wann wird Inhalt als Anweisung behandelt und was begrenzt die Wirkung? |
| SC1 | Bedarf und Vorgabe für direkte und indirekte Nutzung prüfen | Welche vereinbarte Aufgabe braucht das nur im Build verwendete Paket? |
| SC2 | Wirksame Versionsbindung je Schritt prüfen | Was legt die indirekten Versionen beim nächsten Build fest? |
| SC3 | Alle benutzten Versionen extern abgleichen | Welche Version fehlt im datierten Bericht, wenn Tests ein anderes Paket verwenden? |
| TE1 | Jede prüfbare Aussage berücksichtigen | Welcher Test erkennt eine zweite Meldung trotz erfolgreicher Zustellung? |
| TE2 | Erwartung aus dem Auftrag herleiten | Wie bestimmt man das Fristende unabhängig von der geprüften Funktion? |
| TE3 | Stand und vollständiges Laufergebnis prüfen | Was lässt ein übersprungener Fall offen? Wäre ein Fehler belegt? |
| TE4 | Gemessene Zeilen und wirksames Ziel vergleichen | Was besagen 85 Prozent bei höherem Ziel oder fehlendem Modul? |
| TE5 | Wirksame Erwartung und echten Prüfling suchen | Was ist ersetzt, die Gegenstelle oder der zu prüfende Versand? |
| TE6 | Grenzwerte, falsche Eingaben und Fehlerwege unterscheiden | Welche Zeitpunkte müssen rund um Mitternacht geprüft werden? |
| UB1 | Jeden Baustein auf den Auftrag zurückführen | Welcher Anforderung dient die technische Verbindungsprüfung? |
| UB2 | Fähigkeit unabhängig von Nutzung prüfen | Wer kann den bisher ungenutzten Export auslösen und welche Vorgabe verlangt ihn? |
| UB3 | Geltungsbereich eines Verbots bestimmen | Welche Daten gelangen über den Zwischenempfänger tatsächlich zur Statistik? |
| DO1 | Vom Produkt zur verständlichen Anleitung gehen | Wie findet ein Benutzer die Erklärung nach dem ersten Start wieder? |
| DO2 | Jede Zusage am Produkt prüfen | Welche Rolle und Fassung braucht die beschriebene Exportfunktion? |

# TODO

[English](../../en/engineering/TODO.md) | [Deutsch](TODO.md)

Was entschieden und noch nicht gebaut ist, offene Fragen, Ideen und bekannte Lücken,
zusammengeführt am 2026-12-06 aus der Roadmap und der früheren To-do-Liste und am selben Tag
mit dem Maintainer durchgegangen ([Entscheidung 72](entscheidungen.md)). ainalyxr führt nichts aus
einem geprüften Projekt aus und hat keine Sandbox ([Entscheidung 73](entscheidungen.md)). **Entschieden sind
nur die ersten beiden Abschnitte; versprochen ist nichts.** Eine Idee wird erst zur Arbeit,
wenn der Maintainer sie entscheidet; die Entscheidung kommt dann in das
[Entscheidungsprotokoll](entscheidungen.md). Jeder Eintrag nennt die Bedingungen, unter denen
er zu den Regeln des Produkts passt.

## Entschiedene Richtung, nicht gebaut

| Punkt | Anmerkungen |
| --- | --- |
| Interaktive Übung | [Kranich](../handbuch.md#kranich) ist nach [Entscheidung 120](entscheidungen.md#120-kranich-als-erste-interaktive-übung) spielbar. Erstnutzung in beiden Sprachen beobachten und Barrierefreiheit in der Desktop-App prüfen. Der [Werkstattweg bis zur Entscheidung](werkstatt/pruefweg.md) und die getrennte reguläre Erstprüfung sind nach Entscheidung 123 konzipiert. Umsetzung und Erprobung stehen aus. |
| Language Server und Parser je Sprache | Die entschiedenen drei Stufen des Sprachzugriffs: Language Server, Parser, reiner Text. Gebaut ist nur reiner Text. |
| Rollen und vier Augen bei hohem Schutzbedarf | Als Regel entschieden; nicht gebaut. Die Freigaberegel meldet Rollen als nicht belegt. |
| Teamserver mit Anmeldung | Der Kern ist so geschnitten, dass es möglich ist; der Betrieb beginnt als lokaler Dienst für eine Person. |
| Installer, Signaturen, Pakete für Windows und Linux | Es gibt nur ein Paket für die Maschine, die baut. |

## Beauftragt, nicht gebaut

Zum Bau beauftragt mit Entscheidung 72. [Entscheidung 94](entscheidungen.md#94-prüfstände-und-befunde-in-der-folgeprüfung)
legt die Regeln für den Vergleich und den Befundverlauf fest.

| Auftrag | Bedingungen |
| --- | --- |
| Ollama als weitere lokale Anbindung, mit einer Antwortform, die ein JSON-Schema festlegt | Dieselben Regeln wie bei LM Studio: nur diese Maschine, kein stiller Ersatz, die ganze Eingabe belegt. Das Schema, wo die Schnittstelle es unterstützt, auch für LM Studio; zu prüfen, ob es die Antworten verschlechtert. |
| Zwei Modelle unabhängig fragen und zeigen, wo sie voneinander abweichen | Übereinstimmung ist kein Beleg; beide Antworten bleiben sichtbar; doppelter Verbrauch und zwei Empfänger in der Frage vor dem Aufruf. |
| Befunde ohne Verlust zusammenführen | Jeder Befund erscheint in der Zusammenfassung genau einmal, durch Code geprüft, oder alle Originale bleiben. |
| Metriken ohne KI (Länge von Funktionen, Parameter, Verschachtelung, Duplikate, ungenutzter Code) | Braucht einen Parser je Sprache; eine Metrik ist eine Stelle zum Hinsehen, kein Mangel; Schwellen sind zu entscheiden. Mit den Parsern. |
| Ein exportiertes Paket importieren | Geprüft gegen sein Inhaltsverzeichnis und den SHA-256 jeder Datei; ein Paket, das nicht passt, wird ganz abgelehnt. Offen: was geschieht, wenn es zum Projekt schon Daten gibt. |
| Dateien, die für einen Aufruf zu lang sind, nach den Symbolen des Language Servers teilen | Nur mit dem Nachweis, dass jede Zeile in genau einem Teil liegt; hängt an den Language Servern. |
| Hinweise „Ungünstig“ im Kommentar einer Datei | KI-Aussage, kein Urteil und keine Note; je Hinweis Stelle mit Zitat, Folge und was besser wäre; ohne benennbare Folge kein Hinweis; keine Mindestzahl; was nur aus anderen Dateien zu sehen wäre, wird als nicht gesehen genannt. Als Befund übernehmen lassen sie sich nicht (77). |
| Je Aufruf nur eine Art von Mangel | Die [feste Form und Gegenprüfung](gegenpruefung.md) sind umgesetzt. Die bisherige Bündelung von Prüfpunkten in Runden (84) bleibt bestehen. Vor einer Aufteilung den Begriff der Art, die Zahl der Aufrufe und die Verbrauchsgrenze klären. |
| Katalog und Bild der Umgebung als Angabe des Anwenders, mit einem Editor für Punkte und Regeln | Texte in der App und in 26 und 27 richtigstellen: nicht die Aussage des Betreibers. Welche Regeln ein Katalog braucht, klärt sich mit dem Editor. Verschärft nur, schaltet nie einen Punkt ab. |
| Im Bild: Firewallregeln, Rechte, Benutzer und Betriebssysteme | Angabe des Anwenders, ungeprüft; verschärft nur. |
| Im Bild: Proxys als eigener Zustand eines Weges | Ein Vergleich bleibt ohne Urteil. |
| Ziele von Verbindungen aus der Konfiguration des Projekts lesen | Ohne KI, als Fakt für den Vergleich mit dem Bild; Konfiguration kann Geheimnisse enthalten: gelesen, nie gesendet. |

## Offene Fragen

Sie brauchen eine Entscheidung des Maintainers.

| Frage | Woher | Stand |
| --- | --- | --- |
| Wie plattformgebundene Behauptungen geprüft werden und wie der Umfang Dateien aufteilt | Entscheidung 5 | Offen; ohne Ausführung zu klären (73). |
| Mehrere Zielumgebungen oder Positionen je Projekt | Entscheidungen 26, 27 | Heute eine je Projekt. |

## Ideen

| Idee | Bedingungen |
| --- | --- |
| Ein Katalog für die Vorgabe selbst (sagt sie was, was nicht, prüfbar, mit Sicherheit; widerspricht eine Forderung dem festen Katalog) | Ein Vorschlag liegt vor; Punkte, Pflichtregeln und Platz im Ablauf sind offen. |
| Rahmen, Teil 2: eine eigene KI-Frage „In dieser Umgebung …“, KI-Ergebnisse an die Umgebung gebunden, eine Tabelle, was eine Änderung veralten lässt | Aus der Skizze in 28. Die Umgebung bliebe aus den Prompts des Lagebilds („zwei Schichten“). |
| Eine Quelle für bekannte Schwachstellen bei SC3 | Nur auf Klick; was gesendet wird, steht in der Frage vor dem Aufruf; kein Treffer heißt nicht „sicher“; welche Quelle, ist offen. |

## Bekannte Lücken

Ohne Entscheidung zu beheben oder zu untersuchen.

Zurzeit keine.

## Aus der früheren To-do-Liste erledigt oder abgelöst

| Eintrag | Wo |
| --- | --- |
| Die Abdeckung nach dem wirklich Gesendeten zählen | Das Lagebild speichert die Dateien im Prompt; was im Umfang fehlt, nennt es. |
| Ein Ergebnis an jede Datei binden, auf die es sich stützt | Jedes Ergebnis trägt die Hashes der Dateien im Prompt; Urteile und Antworten zu Prüfpunkten die ihrer Dateien (36); Kommentare und Sichtungspläne vergleichen den mitgesendeten Kontext (93). |
| Als Beleg nur Zeilen gelten lassen, die im Aufruf mitgegangen sind | Fundstellen werden nur gegen die gesendeten Dateien geprüft (42). |
| Abgleich mit den Anforderungen | Abgelöst durch Stufe 2: die Vorgabe zerlegen und annehmen (69). |
| Die offenen Fragen aus 5, 26, 27, 28, 36, 68 und 69, soweit oben nicht mehr genannt | Entschieden in 72. |
| Sandbox, Tests in der Sandbox, die Ja/Nein-Entscheidungsfrage per Test und die Fragen dazu | Entfallen mit 73: ainalyxr führt nichts aus dem Projekt aus. |
| Vom Umfang ausgeschlossene Paketdateien bei SC1; fremde Projekte im Projekt als Hinweis; Bild, Katalog und Vergleich im Prüfbogen und im Bericht; tragend je Abschnitt; Widersprüche des Lagebilds an den Aussagen der Vorgabe; eingebaute Lagen nicht mehr Vorschlag genannt | Gebaut in 74. |
| Lange Fundstellen | Brechen jetzt überall, wo ein Pfad oder eine Fundstelle steht, an ihren Schrägstrichen um, in der App und im Bericht, wie auf der Seite „Rahmen“ (28, Nachtrag 3). |
| Befunde als Text für den Agenten, der den Code geschrieben hat | Gebaut in 75. |
| Einen Hinweis aus einem Kommentar per Klick als Befund an einen Prüfpunkt übernehmen; ob auch Hinweise „Ungünstig“ | Gebaut in 77; nur Hinweise unter „Genauer ansehen“. |
| Die Vorgabe ohne KI zerlegen; Paketdateien als Vorgabe | Entfallen mit 78: Vorgabedateien sind nur die Markdown-Namen im Wurzelverzeichnis, zerlegt wird nur per KI. |
| Die Wendung „Zitat steht dort nicht“ im Lagebild und an Prüfpunkten sagte nicht, was geschehen ist und was sich tun lässt | Behoben ohne Entscheidung, wie bei der Vorgabe in 80: Lagebild, Befunde und Bericht nennen die Zeile der KI und die Zeile, in der das Zitat wörtlich steht, oder wie viele Zeilen die Datei hat; verschoben und ausgebessert wird nichts. |
| Bei der Vorgabe, Stufe 2: Die Meldung „noch keine Verhaltensaussage als tragend gekennzeichnet“ am Knopf sagte nicht, wie es weitergeht; in der Tabelle standen die Zahlen nicht unter ihren Spalten, Anzahl und Zeilen von „nicht abgedeckt“ ohne Trennung; Auslassungen der KI erschienen als „….; …“ | Behoben ohne Entscheidung: Die Meldung am Knopf trägt den Weg „Verhalten aufklappen und tragende Aussagen kennzeichnen“; Zahlen und ihre Überschriften stehen rechtsbündig, die nicht abgedeckten Zeilen in einer eigenen Spalte; was die KI ausgelassen oder nicht gesehen hat, wird überall ohne „;“ nach einem Satzende verbunden, jeder Eintrag bleibt wörtlich. |
| Die App siezte, das Handbuch duzte | Entschieden vom Maintainer am 2026-12-08: Die App duzt wie das Handbuch, in der Oberfläche, in den Meldungen des Dienstes und im Bericht (siehe [Sprachen](sprachen.md)). Prompts bleiben unverändert; sie duzen das Modell schon. Die Tatsache „Von Ihnen herausgenommen“ bei DO1/DO2 geht mit in den Prompt und bleibt deshalb vorerst. |

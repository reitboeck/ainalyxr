# Warum wir ainalyxr bauen

[English](../en/selbstverstaendnis.md) | **Deutsch** · [Zurück zum Projekt](../../README.de.md)

Den größten Teil des Quelltexts von ainalyxr haben KI-Agenten geschrieben.
Mit dieser App wollen wir dir helfen, den Code zu verstehen, den eine KI
für dich geschrieben hat.

Du darfst uns also gern als Erstes fragen, ob wir unsere eigene Software
verstanden haben.

## „Nur die Struktur“

Du öffnest ein großes Projekt in ainalyxr. Das passiert lokal. Jetzt
möchtest du die KI fragen, welche Dateien du zuerst lesen solltest.
Was bekommt sie, wenn du die Anfrage bestätigst?

„Nur die Struktur.“ So haben wir das mal beschrieben.

In einem [unserer Tests](../../apps/desktop/test/acceptance.ts#L333-L337)
geht die Anfrage an ein lokales Testprogramm. Mit dabei sind die komplette
`README.md` und ein Auszug aus der Builddatei `pom.xml`. Das Testprogramm
erfährt sogar, was die erfundene Werkstatt mit dem letzten abgeschlossenen
Auftrag vorhat.

So viel zu „nur“.

Die Projektbeschreibung kann der KI helfen, dir einen brauchbaren
Vorschlag zu machen. Ob du die Beschreibung deines eigenen Projekts
weitergeben darfst, weißt du allerdings gern **vor** dem Klick.

## Schau uns in den Code

Heute verwenden Vorschau und Anfrage dieselbe Dateiauswahl. Wie würdest
du diese Aussage prüfen? Du kannst direkt hier im Repository anfangen.

1. **Was steht im Dialog?** In [`askTriage`](../../apps/ui/src/app/app.component.ts#L1662-L1680)
   liest die Oberfläche `triage.excerpts`. Welche Information bekommst
   du für jede Datei? Woher weißt du, ob der Text vollständig mitgeht?
2. **Was geht mit?** In [`ProjectTriage.material`](../../apps/service/src/project-triage.ts#L81-L115)
   stehen `guidance.push` und `excerpts.push` direkt untereinander.
   Folge dem einen Eintrag in den [Text der Anfrage](../../packages/core/src/triage.ts#L65-L77)
   und dem anderen in die [Vorschau](../../apps/service/src/project-summary.ts#L122).
   Welcher der beiden enthält den eigentlichen Dateitext?
3. **Was passiert zwischen Vorschau und Versand?** Stell dir vor, du
   änderst in einem zweiten Fenster die Dateiauswahl. In
   [`startTriage`](../../apps/service/src/project.ts#L248-L260) wird
   die Kennung der Vorschau verglichen. An welchen Stellen kann die
   Anfrage noch gestoppt werden?

<details>
<summary>Mit den Tests vergleichen</summary>

Der [Desktop-Test](../../apps/desktop/test/acceptance.ts#L413-L429)
prüft, ob der Dialog beide Pfade und die richtige Angabe zur Kürzung
zeigt. Hier geht die kurze `README.md` vollständig mit, die lange
`pom.xml` nur in Auszügen. In `excerpts` stehen Pfad, Art und
Kürzungsvermerk. Der Text für die Anfrage steht in `guidance`.
Beide Einträge entstehen aus demselben Ausschnitt.

Im [Test des Dienstes](../../apps/service/test/context.test.ts#L313-L325)
dreht sich das Verhältnis um. Diesmal wird die `README.md` gekürzt,
obwohl sie weniger Zeichen enthält als die `pom.xml`. Die Grenze liegt bei
24.000 Byte. Die 24.000 Buchstaben `a` passen genau. Die 12.000 `ü`
brauchen in UTF-8 schon für sich 24.000 Byte. Die Überschrift kommt
noch dazu. [So kürzt ainalyxr den Text.](../../apps/service/src/project-guidance.ts#L24-L34)

Eine [geänderte Auswahl](../../apps/service/test/context.test.ts#L347-L352)
kann die Bestätigung schon beim Start entwerten. Vor der Übergabe prüft
der Dienst die Grundlage erneut. Was das konfigurierte KI-Werkzeug
anschließend mit einer echten Anfrage macht, sagen diese Tests nicht.

</details>

## Wie viel ist genug?

So einen Fehler kriegen wir auch von Hand hin. Was uns beim Entwickeln
mit KI beschäftigt, ist das Tempo. Während wir noch klären, was bei einer
Anfrage mitgeht, kann ein Agent schon den Code schreiben, der ein großes
Projekt auf viele Anfragen verteilt. Gilt unsere Antwort für jede einzelne?

Wir stellen einen Maßstab zur Diskussion. Wer den Einsatz verantwortet,
sollte den Menschen, die mit den Folgen leben müssen, erklären können,
was die Software in ihrem Fall tut. Worauf stützt sich diese Erklärung?
Wie weit reichen die Belege?

Bei unserer Anfrage kommen wir im Code bis zur Übergabe an das
KI-Werkzeug. Für die Frage, wohin es die Daten schickt und was der
Empfänger damit machen darf, brauchen wir vielleicht die Kollegin,
die den Zugang eingerichtet hat, und den Kollegen, der den Vertrag kennt.
Auch das gehört für uns zum Verstehen.

## Probiert es bei euch aus

Nimm eine Zusage, die ihr euren Nutzern macht. Lass jemanden, der gerade
neu im Projekt ist, eine Frage dazu stellen. Versucht gemeinsam, die
Antwort an eurer Software zu zeigen. Wenn du die Architektur entworfen
hast, warte ein paar Minuten mit deiner Erklärung.

Kommt euch die Antwort selbstverständlich vor? Dann schaut mal nach,
wo in eurer Erklärung das Wort „nur“ steckt.

[Unser Vorgehen beim Entwickeln mit KI](verstehen-was-die-ki-gebaut-hat.md) ·
[Werkstatt auf Papier prüfen](technik/werkstatt/auftrag.md) ·
[Eigene Erfahrungen einbringen](../../CONTRIBUTING.de.md)

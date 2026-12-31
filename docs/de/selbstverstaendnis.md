# Warum wir ainalyxr bauen

[English](../en/selbstverstaendnis.md) | **Deutsch** · [Zurück zum Projekt](../../README.de.md)

Den größten Teil des Quelltexts von ainalyxr haben KI-Agenten geschrieben.
Mit dieser App wollen wir dir helfen, den Code zu verstehen, den eine KI
für dich geschrieben hat.

Du darfst uns also gern als Erstes fragen, ob wir unsere eigene Software
verstanden haben.

## „Nur die Struktur“

So haben wir mal beschrieben, was die KI bekommt, wenn du sie fragst,
welche Dateien eines Projekts du zuerst lesen solltest.

Dann schauen wir uns an, was bei einer solchen Anfrage tatsächlich
übertragen werden soll. Die komplette Projektbeschreibung ist dabei. Ein
Teil der Builddatei auch.

Beides ist durchaus sinnvoll. Unsere Aussage ist trotzdem falsch.

Inzwischen zeigt ainalyxr vor dem Senden an, aus welchen Dateien Inhalte
in die Anfrage übernommen werden und ob diese vollständig oder
auszugsweise enthalten sind.

Aber woher wissen wir eigentlich, dass diese Anzeige jetzt stimmt?

## Schau uns in den Code

Für die [erfundene Werkstatt im Desktop-Test](../../apps/desktop/test/acceptance.ts#L333-L337)
legen wir eine kurze `README.md` und eine lange Builddatei namens
`pom.xml` an. Ein lokales Testprogramm übernimmt die Rolle des KI-Clients.
Im Dialog steht bei der `README.md` „vollständig“ und bei der `pom.xml`
„gekürzt“. Wie prüfst du, ob das bei beiden Dateien stimmt?

1. **Was steht im Dialog?** In [`askTriage`](../../apps/ui/src/app/app.component.ts#L1688-L1706)
   liest die Oberfläche `triage.excerpts`. Welche Information bekommst
   du für jede Datei? Woher weißt du, ob der Text vollständig mitgeht?
2. **Was geht mit?** In [`ProjectTriage.material`](../../apps/service/src/project-triage.ts#L81-L115)
   stehen `guidance.push` und `excerpts.push` direkt untereinander.
   Folge dem einen Eintrag in den [Text der Anfrage](../../packages/core/src/triage.ts#L65-L77)
   und dem anderen in die [Vorschau](../../apps/service/src/project-summary.ts#L122).
   Welcher der beiden enthält den eigentlichen Dateitext?
3. **Was passiert zwischen Vorschau und Versand?** Stell dir vor, du
   änderst in einem zweiten Fenster die Dateiauswahl. In
   [`startTriage`](../../apps/service/src/project.ts#L256-L268) wird
   die Kennung der Vorschau verglichen. An welchen Stellen kann die
   Anfrage noch gestoppt werden?

<details>
<summary>Mit den Tests vergleichen</summary>

Der [Desktop-Test](../../apps/desktop/test/acceptance.ts#L413-L429)
prüft, ob der Dialog beide Dateipfade und die erwarteten Angaben zur
Kürzung zeigt. Was im Text der Anfrage steht, lässt sich an diesen
beiden Anzeigen allein noch nicht ablesen.

Schau dir dazu die [drei Zeilen ab `const excerpt`](../../apps/service/src/project-triage.ts#L81-L115) an.
Für jede Datei bestimmt `capped`, wie viel Text in die Anfrage passt.
Genau dieser Text landet in `guidance`. Für die Vorschau vergleicht der
Dienst ihn mit dem Original. Weichen die Texte voneinander ab, vermerkt
er in `excerpts` neben Pfad und Dateiart, dass er den Text gekürzt hat.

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

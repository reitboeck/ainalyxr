# Was wir beim Prüfen von ainalyxr gelernt haben

[English](../en/prueferfahrungen.md) · [Zurück zum Projekt](../../README.de.md) · [Rundgang in Bildern](rundgang.md)

Die KI zitiert die richtige Zeile. Der Test ist grün. Die Datei hat
sich seit gestern kein bisschen verändert. Drei gute Nachrichten.
Für welche Entscheidung reicht eigentlich welche davon?

Die ersten drei Fehler haben wir beim [Durchspielen der ersten
Projektprüfung](technik/erstdurchlauf.md#reproduzierte-fehler) in
ainalyxr selbst nachvollzogen und korrigiert. Die fünf
[Gegenproben](#gegenproben) danach stellen wir absichtlich her.
Ein Test allein erzählt uns nicht, ob der Fehler je aufgetreten ist.

## Beobachtete Fehler

### „Nur die Struktur“ verriet zu wenig

Wir wollten wissen, welche Dateien zuerst eine Prüfung lohnen.
Die Kurzbeschreibung legte nahe, die KI bekomme dafür nur die
Projektstruktur. Die Anfrage enthielt auch Text aus Projektvorgaben
und Auszüge aus Builddateien. Wer über die Weitergabe entscheiden soll,
braucht diese Information vorher.

Vor dem Senden siehst du jetzt, aus welchen Vorgaben und Builddateien
Text mitgeht. Für den Hinweis „gekürzt“ vergleicht der Dienst den
[Auszug mit dem Original](../../apps/service/src/project-triage.ts#L81-L115).
Im [Test mit einer offenen Weitergabefrage](../../apps/service/test/support.test.ts#L502-L515)
steht die Builddatei in der Vorschau. Die Anfrage erreicht den Testclient
nicht. Was ein echter Anbieter mit Daten nach der Übergabe macht,
bleibt eine eigene Frage.

[Die ganze Spur vom Dialog bis zum Versand selbst verfolgen](selbstverstaendnis.md)

### Die kürzere Fassung war länger

Die letzte Zeile einer Vorgabe fehlte in der Anfrage. Trotzdem erschien
die Datei in der Vorschau als vollständig. Der eingefügte Hinweis auf
die Kürzung war länger als der entfernte Text. Der Vergleich der
Textlängen lieferte uns ausgerechnet hier die falsche Antwort.

Heute [vergleichen wir den Ausschnitt mit dem Original](../../apps/service/src/project-summary.ts#L68-L71).
Der [Test mit 60.001 Byte](../../apps/service/test/context.test.ts#L306-L311)
überschreitet die Grenze für den Projektüberblick um ein Byte. Er prüft
den Kürzungsvermerk. Ob die fehlende Zeile dein Urteil ändert, kannst
du erst beurteilen, wenn du sie im Original gelesen hast.

### Fünf Pflichtpunkte, sechs offene Punkte

Bei fünf Pflichtpunkten meldete die Leiste „Nächster Schritt“ sechs
fehlende. Nach einem negativen Urteil verschwand eine weiterhin offene
Frage zur dauerhaften Speicherung ganz aus dem Hinweis. Wir hatten zwei
Aufgaben in eine Zahl gepackt. Eine betrifft die Einstufung, die andere
das Urteil über einen Prüfpunkt.

Die [Leiste trennt beides](../../apps/ui/src/app/next.ts#L224-L229).
Im [Test](../../apps/ui/test/next.test.ts#L259-L278) bleibt die Frage zur
Speicherung erreichbar, auch wenn bereits ein Test fehlgeschlagen ist.
Der Prüfer kann den Einsatz weiterhin ablehnen. Ob die Software wirklich
Daten speichert, kann die Leiste nicht beantworten.

## Gegenproben

### Wie kann ein Kommentar veralten, wenn die Datei gleich bleibt?

Lass die Datei unangetastet. Ändere nur die Beschreibung der Aufgabe
ihrer Komponente im Projektüberblick. Diese Beschreibung hat die KI
beim Kommentieren mitgelesen. Würdest du den Kommentar noch verwenden?

Der [Dienst ermittelt den Kontext je Datei](../../apps/service/src/project-comments.ts#L44-L63).
Im [Test mit zwei Komponenten](../../apps/service/test/context.test.ts#L61-L78)
ändert sich zunächst eine Aussage, die beim ersten Kommentar gar nicht
mitging. Erst die Änderung der mitgegebenen Aussage macht ihn überholt.
Der Vergleich sagt etwas über die Grundlage des Kommentars. Ob der
Kommentar fachlich stimmt, bleibt zu prüfen.

### Du hast zugestimmt. Wozu genau?

Vier Teile eines Projekts stehen in einer gemeinsamen Vorschau.
Die Anfragen für die ersten beiden warten noch. Jetzt tauschen die
anderen beiden Teile ihre Verzeichnisse. Die Dateinamen der ersten
beiden Teile sind gleich geblieben. Reicht die Bestätigung noch?

Der [Test mit besetzter Warteschlange](../../apps/service/test/context.test.ts#L141-L162)
hält beide Aufrufe bis nach dem Tausch an. Beide enden ohne Versand.
Die [erneute Prüfung vor der Übergabe](../../apps/service/src/project-overview-calls.ts#L83-L100)
bezieht die gemeinsame Aufteilung ein. Was bereits an einen Client
übergeben wurde, lässt sich auf diesem Weg nicht zurückholen.

### Die Fundstelle stimmt. Hat die KI recht?

Im [Rundgang](rundgang.md#der-test) zeigt ein Zitat den Aufruf
`Search.update(order)`. Ob ein abgeschlossener Auftrag in der Suche
bleibt, erfahren wir erst aus dem erfundenen Prüfprotokoll.

Dreh die Frage um. Eine zweite KI widerspricht einem Befund und liefert
eine [überprüfbare Fundstelle](../../packages/core/src/challenge.ts#L24-L37).
Im [Test zur Gegenprüfung](../../apps/service/test/review.test.ts#L489-L509)
bleibt das frühere „stimmt“ erhalten. Erst der Prüfer verwirft den Befund
mit Begründung. Der Test prüft, wer das Urteil ändern kann. Welches
Urteil richtig ist, entscheidet er nicht.

### Alle Tests grün. Für welchen Stand?

Nimm einen bestandenen Test und lass die Bestätigung weg, dass die
geprüfte Version zu deinem Projekt passt. Ein identischer Produktname
hilft dir dabei wenig.

Die [Prüfung der Zuordnung](../../packages/core/src/test-evidence.ts#L128-L144)
verlangt eine ausdrückliche Bestätigung. Der
[Test mit fehlender Zuordnung](../../apps/service/test/support.test.ts#L442-L453)
zeigt, dass der Dienst das Ergebnis so nicht übernimmt. Er kann nicht
feststellen, ob jemand die falsche Version bestätigt hat. Dafür brauchst
du die Herkunft des Berichts und einen nachvollziehbaren Bezug zum Stand.

### Der Befund ist weg. Ist der Fehler behoben?

Du liest die aufrufenden Stellen nach und findest den früheren Fehler
nicht wieder. Den Code hast du dabei nicht ausgeführt. Was darf jetzt
im Bericht stehen?

Die [Folgeprüfung](../../packages/core/src/cycles.ts#L226-L240) hält
fest, wo du nachgesehen hast und wie weit die Nachprüfung reicht. Im
[Test](../../apps/service/test/review.test.ts#L678-L696) bleibt der
früher bestätigte Befund trotz dieser Suche wirksam. Für eine bestätigte
Behebung brauchst du einen eigenen Nachweis. Das bloße Ausbleiben einer
neuen KI-Meldung reicht erst recht nicht.

---

**Welche Gegenprobe fehlt?** Nimm eine Annahme aus eurem letzten
Review. Ändere genau eine Bedingung, unter der ihr sie für richtig
gehalten habt. Woran würdet ihr merken, dass ihr neu urteilen müsst?

[Mit einem erfundenen Beispiel beitragen](../../CONTRIBUTING.de.md) ·
[Mögliche Sicherheitsprobleme vertraulich melden](../../SECURITY.de.md)

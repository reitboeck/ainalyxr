# Auftrag 42 ist abgeschlossen. Warum ist er noch offen?

[English](../en/rundgang.md) · [Zurück zum Projekt](../../README.de.md) · [Direkt zur Übung Kranich](#kranich)

Stell dir vor, du sitzt im Kundendienst. Die Werkstatt hat Auftrag 42
archiviert. Du suchst nach offenen Aufträgen. Darf die Nummer noch
auftauchen?

Für **Atelier** gilt eine klare Zusage. Abgeschlossene Aufträge müssen
aus der aktiven Suche verschwinden. Wir prüfen, ob wir uns darauf
verlassen können.

*Alle Bilder zeigen Ausschnitte der echten Desktop-App. Atelier ist
ein erfundenes Beispiel für diesen Rundgang. Die KI-Aussagen sind
vorbereitet, das Prüfprotokoll ist erfunden. Ein lokales Testprogramm
hat die Antworten geliefert. Die App hat Atelier und seine Tests
nicht ausgeführt.*

## Wo anfangen?

Der Projektüberblick nennt den Abschluss als Einstieg. Lies die
beiden Aussagen im ersten Absatz getrennt. Was soll passieren?
Was sagt die KI über den Ablauf?

<img src="bilder/atelier-ueberblick.png" width="1274" height="922" alt="Vorbereiteter Projektüberblick mit den Aufrufen für Archiv und Suche und der Vorgabe zur aktiven Suche.">

„Die Suche wird aktualisiert“ lässt offen, **was die Suche danach zeigt**.

## Zwei Aufrufe

Rechts siehst du die beiden Dateien, auf die der Code verweist.
Wo würdest du nachlesen, wann ein Auftrag als archiviert gilt?
Wo steht, was danach in der Suche erscheint?

<img src="bilder/code.png" width="1730" height="950" alt="Orders.java ruft in Zeile 8 Archive.save und in Zeile 9 Search.update auf. Rechts stehen die beiden erkannten Dateien.">

Die Reihenfolge der Aufrufe kannst du nachlesen. Im Ausschnitt fehlt
die Umsetzung der Suche. Vielleicht liest sie den neuen Status aus
dem Archiv und blendet abgeschlossene Aufträge selbst aus. Dann wäre
`update` genau der richtige Aufruf.

## Was bedeutet das grüne Zitat?

Die vorbereitete KI-Aussage legt sich fest. Ein archivierter Auftrag
kann weiter als offen erscheinen. Die App findet das Zitat in Zeile 9.
Was würdest du dem Kundendienst jetzt sagen?

<img src="bilder/atelier-frage.png" width="1266" height="1062" alt="Vorbereiteter Befund mit bestätigtem Zitat. Als Annahme steht dort, dass die Suche archivierte Aufträge nicht selbst entfernt. Das Urteil lautet „braucht einen Test“.">

Wir wählen **„braucht einen Test“**. Eine brauchbare Gegenprobe beginnt
mit einem Auftrag, der in der aktiven Suche sichtbar ist. Schließe ihn ab,
prüfe den Eintrag im Archiv und wiederhole dieselbe Suche. Was müsste
passieren, damit du dein Urteil änderst?

## Der Test

Die Werkstatt liefert ein Protokoll für Atelier 1.0. Auftrag 42 ist
archiviert. In der aktiven Suche steht er immer noch als offen.

<img src="bilder/atelier-protokoll.png" width="1450" height="640" alt="Erfundener Testbericht für Atelier 1.0. Der Test mit einem Auftrag ist ohne Ausfall fehlgeschlagen.">

Ein einziger solcher Fall widerlegt die Zusage. Warum die Suche den
Auftrag liefert, wissen wir noch nicht. Auch einen Ausfall hat die
Werkstatt in diesem Versuch nicht untersucht.

## Zwei verschiedene Urteile

**Liefen alle Tests dieses Stands erfolgreich?** Der Prüfer ordnet das
Ergebnis dem passenden Stand und Prüfpunkt zu. Er hält „nicht erfüllt“
mit Begründung fest. Der fehlgeschlagene Versuch kann kein positives
Urteil tragen.

<img src="bilder/atelier-beleg.png" width="1266" height="1074" alt="Am Prüfpunkt für die Testergebnisse ist ein Fehlschlag erfasst. Der Prüfer begründet sein negatives Urteil mit Auftrag 42.">

**Trifft der Befund zur Suche zu?** Wir kehren zu derselben Aussage
zurück. Die Fundstelle ist unverändert. Neu ist die Beobachtung aus
der Werkstatt. Jetzt wählen wir „stimmt“ und nennen den Grund.

<img src="bilder/atelier-befund.png" width="1266" height="1072" alt="Derselbe vorbereitete Befund mit Prüferurteil „stimmt“ und Verweis auf den Versuch mit Auftrag 42.">

Ein Test ist fehlgeschlagen. Die Anforderung an die Suche ist verletzt.
Beide Urteile gehen auf denselben Versuch zurück.

## Was bleibt offen?

Im Prüfbogen kannst du später nachlesen, für welchen Einsatz das Urteil
galt und worauf es beruhte.

<img src="bilder/atelier-bogen.png" width="1266" height="392" alt="Ausschnitt des Prüfbogens mit dem Einzelplatz ohne Netz, dem bestätigten Befund und der Begründung.">

Von sechs Pflichtpunkten ist einer erfüllt. Zwei sind nicht erfüllt,
drei sind noch offen. Das reicht uns hier, um den Einsatz abzulehnen.
Die offenen Fragen bleiben sichtbar.

<img src="bilder/atelier-entscheidung.png" width="1274" height="960" alt="Entscheidung zu Atelier 1.0. Der Prüfer lehnt den Einsatz ab und verlangt eine Nachprüfung der Korrektur.">

## Was hat die Korrektur geändert?

In der nächsten Fassung steht in Zeile 9 `remove` anstelle von
`update`. Würdest du die Entscheidung jetzt ändern?

<img src="bilder/diff.png" width="2172" height="892" alt="Schreibgeschützter Zeilenvergleich. Links steht Search.update, rechts Search.remove.">

Wir würden zuerst den Versuch mit dieser Fassung wiederholen. Danach
würden wir die Suche beim Abschluss einmal ausfallen lassen. Was sieht
der Kundendienst, wenn die Suche wieder erreichbar ist? Und was passiert
mit den Aufträgen, die vor der Änderung schon im Archiv waren?

Hier endet der Rundgang. Für die geänderte Fassung liegt uns kein
Nachtest vor. Die [Folgeprüfung im Handbuch](handbuch.md#folgeprüfung) erklärt,
wie du mit einem eigenen früheren Prüfstand weiterarbeitest.

## Kranich

**Jetzt bist du dran.** Kranich ist ein eigener Fall. Du kannst ihn
in der App unter „Übung · Kranich“ ohne Modellkonto beginnen. Eine
Kundenfrage ist der Ausgangspunkt.

<img src="bilder/kranich.png" width="1820" height="1200" alt="Kranich fragt, ob ein Lieferhinweis nach dem Verschwinden des Auftrags aus der Suche noch gespeichert ist.">

Lies die Anfrage links. Rechts kannst du beim Betrieb oder der Prüfstelle
nachfragen. Welche Unterlage brauchst du als Nächstes? Und welche
Beobachtung würde deine erste Vermutung widerlegen?

<img src="bilder/kranich-nachfragen.png" width="2720" height="1996" alt="Kranich mit geöffneter Kundenanfrage und wählbaren Nachfragen. Keine Auflösung ist geöffnet.">

Du begleitest drei Lieferungen. Die KI-Aussagen sind vorbereitet.
Du entscheidest, wann du Hilfe oder die Auflösung öffnest.

[Kranich im Handbuch](handbuch.md#kranich) · [App selbst bauen](aus-dem-quelltext-bauen.md) · [Unsere Prüferfahrungen](prueferfahrungen.md)

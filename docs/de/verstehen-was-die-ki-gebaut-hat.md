# Verstehen, was die KI gebaut hat

[English](../en/understanding-ai-code.md) | [Deutsch](verstehen-was-die-ki-gebaut-hat.md)

Ein Agent schreibt dir in einer Woche ein lauffähiges Programm mit 80.000 Zeilen.
Lesen kann die 80.000 Zeilen in einer Woche niemand.

Um diese Lücke geht es hier. Deshalb gibt es ainalyxr.

## Zweierlei

„Vibe Coding“ heißt zweierlei.

Im engen Sinn: Du sagst, was du willst, nimmst, was zurückkommt, und schaust dir den
Code nicht an. Läuft es, ist es fertig. Für ein Wegwerfskript oder einen Prototyp auf
dem eigenen Rechner ist das in Ordnung.

Im professionellen Sinn: Du entwickelst im Gespräch mit einer KI, aber die Architektur
bestimmst du. Du liest, was zurückkommt. Du wirfst weg, was falsch ist. Du testest. Und
du stehst für das Ergebnis ein. Der Agent schreibt den Großteil des Codes. Verantwortlich
bist du für alles.

Von außen sieht beides gleich aus. Den Unterschied merkst du an dem Tag, an dem die
Software irgendwo hin soll, wo sie Schaden anrichten kann. Ins Netz eines Kunden. In ein
System mit Personendaten. Auf einen Rechner, der etwas steuert.

ainalyxr ist für die zweite Bedeutung gebaut. Und für den Moment, in dem jemand sagen
muss: Ja, das darf rein.

## Schieflage

Jahrzehntelang waren Schreiben und Lesen von Code ungefähr gleich schnell. Ein Entwickler
schreibt ein paar hundert Zeilen am Tag, ein Prüfer liest sie am nächsten. Der Diff ist die
natürliche Einheit: die Änderung, gegen einen bekannten Stand, von jemandem, dessen
Gewohnheiten du kennst.

Agenten haben dieses Gleichgewicht gekippt. Schreiben ist schnell und billig geworden.
Lesen ist genau so langsam geblieben, wie es immer war. Was daraus folgt, ist absehbar.

**Es gibt keinen Vorher-Stand.** Ein Programm, das aus einer Spezifikation entsteht, hat
nichts, wogegen du vergleichen könntest. Jede Zeile ist neu.

**Die Menge ist zu groß.** Fünfzigtausend neue Zeilen sind kein Review. Das ist eine
Lektüre, die keiner zu Ende bringt.

**Der Code sieht gut aus.** Plausiblen Code erzeugen ist das, was diese Modelle am besten
können. Gute Namen, sauberer Aufbau, selbstbewusste Kommentare. Plausibilität ist kein
Beleg. Bei erzeugtem Code ist sie der Normalfall und sagt gar nichts.

**Die Tests hat derselbe Agent geschrieben.** Sie prüfen, was er gebaut hat. Nicht
unbedingt, was verlangt war. Grüne Tests zeigen, dass der Code mit sich selbst
übereinstimmt.

**Die Vorgabe ist nicht das Verhalten.** `AGENTS.md`, `SPEC.md` und Verwandte sagen, was
dem Agenten aufgetragen wurde. Sie sagen nicht, was er getan hat, was er ausgelassen hat
und was er dazugebaut hat, ohne dass es jemand wollte.

Ein Diff, links alt, rechts neu, beantwortet die Frage: Was hat sich geändert? Bei einem
System, das eine KI gebaut hat, lautet die Frage anders. Was ist das? Was tut es? Und darf
es in diese Umgebung?

Andere Frage. Braucht ein anderes Vorgehen.

## Verstehen

Verstehen heißt nicht, jede Zeile gelesen zu haben. Das macht keiner, auch nicht bei Code
von Menschen.

Verstehen heißt, mit Belegen antworten zu können auf das, was ein erfahrener Prüfer bei
fremdem Code fragt:

- Was tut das Produkt, und welche Funktionen hat es?
- Woraus besteht es, wie ist es gegliedert, welche Komponenten reden miteinander?
- Mit wem redet es draußen? Netz, Dateien, Umgebungsvariablen, gestartete Programme, der
  Bildschirm.
- Woher kommen Daten, wo bleiben sie liegen, wohin gehen sie?
- Was passiert, wenn etwas schiefgeht?
- Welcher Vorgabe ist es gefolgt, welche hat es ignoriert, und was tut es, das keiner
  verlangt hat?
- Welche Fremdpakete schleppt es mit, und erlaubt die Zielumgebung die überhaupt?

Die Fragen gehen von außen nach innen. Vom Produkt als Ganzem zur Architektur, zu den
Komponenten, zu einzelnen Funktionen, zu einzelnen Zeilen. Das Kleine liest du im Licht des
Großen. Eine Zeile, die eine Netzverbindung öffnet, bedeutet in einem Werkzeug ohne
Internet etwas völlig anderes als in einem Webdienst.

## Unterschrift

Warum du dir das nicht sparen kannst?

Weil unter der Freigabe dein Name steht. Nicht der des Agenten.

Es gibt zwei Arten von Risiko. Sie brauchen unterschiedliche Sorgfalt.

**KI-Fehler.** Der Agent meint es gut und liegt daneben. Die typischen Funde in erzeugtem
Code sind alles andere als exotisch:

- eine Schnittstelle oder ein Parameter, den es nicht gibt, so verpackt, dass nichts
  abstürzt;
- Fehler, die gefangen und verschluckt werden, damit der Gutfall weiterläuft;
- eine Funktion, die vollständig aussieht und eine Konstante zurückgibt;
- Randfälle, die in der Spezifikation stehen und im Code fehlen;
- eine Sicherheitsregel aus der Vorgabe, an einer Stelle umgesetzt und an drei anderen
  vergessen;
- ein Paket, für eine einzige Hilfsfunktion dazugeholt, mit seinem ganzen Anhang.

Mit einer konkreten Frage findest du im Code Zusammenhänge, die dir bei der Vorführung
entgehen. Was du dabei übersehen hast, weißt du hinterher immer noch nicht.

**Eine feindliche Quelle.** Kannst du nicht ausschließen, dass jemand den Quelltext, ein
Paket, die Vorgabedateien oder die Eingaben des Agenten beeinflusst hat, werden die Fragen
schärfer. Verhalten, das keiner verlangt hat. Versteckte Verbindungen nach außen. Code, der
sich unter bestimmten Bedingungen anders verhält. Pakete, die nicht sind, was ihr Name sagt.

Ein Review, das gute Absicht unterstellt, findet so etwas nicht. Deshalb fragt ainalyxr vor
allem anderen nach der Bedrohungsannahme. Und deshalb macht „feindliche Quelle“ weitere
Prüfpunkte zur Pflicht.

## Regeln

Mit diesen Regeln ist ainalyxr gebaut. Und genau diese Regeln setzt es in einer Prüfung
durch.

**Die Architektur gehört dem Menschen.** Der Agent schlägt vor und setzt um. Über Grenzen,
Daten, Sicherheit und Abhängigkeiten entscheidet ein Mensch, und es steht irgendwo
geschrieben.

**Die Vorgabe ist ein Vertrag.** Ein Wunschzettel ist sie nicht. Was der Agent gesagt
bekommt, steht in Dateien, die versioniert sind wie Code. Eine Prüfung hält den Code
dagegen, Aussage für Aussage.

**Plausibel ist kein Beleg.** „Sieht richtig aus“ und „lief einmal“ beweisen nichts. Ein
Beleg ist ein Fakt, aus dem Code gelesen. Eine Fundstelle, die dort steht, wo sie behauptet
wird. Oder ein Testergebnis, das du selbst gesehen hast.

**Fakten, Behauptungen und Entscheidungen bleiben getrennt.** Was ein Werkzeug gelesen hat,
was ein Modell gesagt hat und was ein Mensch entschieden hat, sind drei verschiedene Dinge.
Wer sie vermischt, macht aus einer KI-Aussage einen „Befund“, den nie jemand geprüft hat.

**Den Blick wechseln.** Du kannst ein anderes Modell um eine Gegenprüfung
bitten. Auch wenn beide übereinstimmen, prüfe selbst, was der Code belegt.

**Nichts gefunden heißt nicht nichts da.** Eine Namensliste, die in einer Sprache, die sie
nicht kennt, keinen Netzzugriff findet, hat gar nichts gesagt. Ein Werkzeug muss sagen, wo
es nicht hingeschaut hat.

**Eine Antwort wird nie repariert.** Ist die Antwort eines Modells abgeschnitten, leer oder
nicht in der verlangten Form, fliegt sie raus, und das wird gesagt. Wer sie auffüllt,
erzeugt ein Ergebnis, das vollständig aussieht und es nicht ist.

**Veraltet ist veraltet.** Ein Urteil gehört zu dem Stand der Dateien, auf dem es gefällt
wurde. Ändert sich eine Datei, wird das Urteil markiert. Still übernommen wird es nicht.

**Ein Test beweist, was er testet.** Grüne Tests vom selben Agenten zeigen, dass der Code
mit sich selbst übereinstimmt. Welche Behauptung sie tatsächlich klären, musst du dir
ansehen.

## Katalog für Katalog

ainalyxr macht aus diesen Regeln ein Verfahren.

Zuerst liest es das Projekt ohne KI und sammelt Fakten: Dateien, Sprachen, Pakete,
Wirkungen nach außen. Dann beantwortet ein Modell feste Fragen zum Ganzen. Du hast ein
Lagebild davon, was das System ist, bevor du auf irgendein Detail schaust. Eine Einstufung,
die du bestätigst, legt fest, welche Prüfpunkte gelten und welche davon Pflicht sind.

Die Prüfpunkte kommen aus mehreren Katalogen. Einer nach dem anderen.

**Der feste Katalog.** Die Fragen, die jede Prüfung von fremdem Code stellt: Kontext,
Makro-, Mikro- und Nanoarchitektur, Schichten, Datenhaltung, Datenflüsse, Resilienz,
Sicherheit, Lieferkette, Tests und ungewolltes Verhalten.

**Die Vorgabe des Projekts.** In einzelne Aussagen zerlegt, von dir angenommen, und jede
davon ein Prüfpunkt: Hält sich der Code daran?

**Die Zielumgebung.** Ein eigener Katalog, der Punkte zur Pflicht macht und eigene
dazulegt. Dazu ein Bild der Umgebung, gegen das die Verbindungen nach außen abgeglichen
werden.

Bei vielen Prüfpunkten kannst du ein Modell nach Befunden mit Fundstellen
fragen. ainalyxr prüft, ob die Zitate dort stehen. Du prüfst die Schlussfolgerung.
Bei TE3 etwa brauchst du den Nachweis, wie die Tests für diesen Stand ausgingen.

Für „Darf“ braucht jeder Pflichtpunkt ein aktuelles Urteil. Er muss erfüllt, begründet nicht anwendbar oder mit begründetem Restrisiko akzeptiert sein. Entscheidende Sachfragen zu Rahmen und Einstufung müssen geklärt und die betroffenen Festlegungen erneut bestätigt sein. [Die Freigaberegel](fester-katalog.md#urteile-und-freigaberegel) macht diese Voraussetzungen sichtbar.

Dann kannst du sagen: Ja, das Ding kann ich einbauen.

## Grenzen

Dein Urteil ersetzt ainalyxr nicht. Und auch nicht den Lauf des Codes in einer
kontrollierten Umgebung: Vom geprüften Projekt führt es derzeit gar nichts aus.

Was du bekommst, ist ein Verfahren. Belege, die an ihre Quelle gebunden sind. Und einen
Nachweis, was geprüft wurde und was nicht.

Entscheiden musst du selbst.

## Selbstversuch

ainalyxr ist selbst durch Vibe Coding entstanden, im professionellen Sinn. KI-Agenten haben
den Großteil des Codes geschrieben. Ein Entwickler hat die Architektur bestimmt, die
Entscheidungen aufgeschrieben, gelesen, verworfen und für jedes Verhalten Tests verlangt.
Die Entscheidungen stehen im
[Entscheidungsprotokoll](technik/entscheidungen.md).

Das Verfahren in diesem Text ist dasselbe, mit dem ainalyxr gebaut wurde. Und dasselbe, das
es anwendet.

[Was wir beim Prüfen von ainalyxr gelernt haben](prueferfahrungen.md)
zeigt Fehler, die uns dabei unterlaufen sind, und Gegenproben, die du
auch in deinem Projekt ausprobieren kannst.

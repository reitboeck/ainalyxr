# Der feste Katalog

[English](../en/fixed-catalogue.md) | [Deutsch](fester-katalog.md)

ainalyxr prüft ein Projekt gegen drei Quellen: die eigene Vorgabe des Projekts, einen festen
Katalog, der für jedes Projekt gleich ist, und, wenn du einen wählst, den Katalog einer
Zielumgebung. Hier geht es um den festen Katalog: seine 41 Prüfpunkte in 13 Gruppen, wie ein
Punkt zur Pflicht wird und was „unauffällig“ heißt.

Die genauen Regeln, mit jeder Bedingung und jeder Spalte, stehen in der
[technischen Referenz](technik/katalog.md).

## Wie ein Prüfpunkt aufgebaut ist

Jeder Prüfpunkt hat eine Kennung (etwa SE1), einen kurzen Text, eine Frage und eine Angabe,
was „erfüllt“ heißt. Er gilt nur unter einer Bedingung aus der Einstufung. Ein Punkt, der nicht
gilt, steht nicht auf der Liste. Jedes Urteil setzt du. ainalyxr zeigt, was es gelesen hat
(Fakten), was eine KI gesagt hat (Behauptungen) und was du entschieden hast, und hält das
auseinander.

Manche Punkte kann ainalyxr teilweise belegen, indem es den Code liest. Andere brauchen einen
Test, und weil ainalyxr keine Tests ausführt, kommt dieser Beleg von außen. Ein paar kann nur ein
Mensch beurteilen: CX1, GD0, NA2 (ein Werkzeuglauf von außen), SC3 (eine Quelle für
Schwachstellen von außen), TE3 (ein Testergebnis) und TE4 (eine gemessene Abdeckung) gehen nie an
ein Modell.

## Die Gruppen und ihre Punkte

### Vorgabe (GD)

Ob die Vorgabe des Projekts der Maßstab ist, und was sie sagt.

- **GD0 Vorgabe als Maßstab angenommen.** Du zerlegst die Vorgabe in prüfbare Aussagen, legst
  ihre Arten fest und nimmst sie an. GD0 ist immer Pflicht. Solange die Vorgabe nicht für die
  Dateien angenommen ist, wie sie jetzt sind, lässt sich GD0 nicht auf „erfüllt“ setzen.
- **GD1, GD2 …** Jede angenommene Aussage der Vorgabe wird ein eigener Prüfpunkt: Hält sich der
  Code daran?

### Kontext (CX)

Wer das System benutzt und mit wem es redet.

- **CX1 Nutzer und Nachbarn beschrieben.** Steht irgendwo, wer das System benutzt und mit
  welchen anderen Systemen es redet? Ob das stimmt, kann nur sagen, wer das System kennt.
- **CX2 Verbindungen nach außen wie beschrieben.** Passen die Verbindungen im Code zu denen, die
  die Vorgabe beschreibt, in beide Richtungen? Gilt, wenn das Projekt Verbindungen annimmt oder
  selbst ins Netz geht.

### Makroarchitektur (MA)

Die Bauform des Ganzen.

- **MA1 Bauform wie verlangt.** Welche Bauform hat das System (etwa ein einzelnes Programm, ein
  Dienst, mehrere Prozesse), und ist es die, die die Vorgabe verlangt?
- **MA2 Kopplung an andere Systeme.** Wie das System an die Systeme gebunden ist, die es übers
  Netz erreicht, und ob das zur Vorgabe passt. Gilt, wenn das Projekt ins Netz geht.

### Mikroarchitektur (MI)

Die Bausteine und wie sie zueinander stehen.

- **MI1 Bausteine mit benannter Aufgabe.** Hat jedes Modul, jede Komponente eine erkennbare
  Aufgabe?
- **MI2 Beziehungen, Kreise.** Gibt es Importkreise zwischen den Bausteinen? ainalyxr liest die
  Importe selbst. Liest es alle und findet keinen Kreis, ist der Punkt automatisch belegt.
  Ungeklärte JavaScript- oder TypeScript-Importe verhindern den automatischen Beleg.
  Das Urteil gilt für alle Dateien im geprüften Umfang, auch für solche ohne Importe.
- **MI3 Schmale Schnittstellen.** Benutzen sich Bausteine über wenige, klar umrissene Funktionen
  oder Klassen?

### Nanoarchitektur (NA)

Der Code im Kleinen.

- **NA1 Übergroße Funktionen und Klassen.** Gibt es Funktionen oder Klassen, die mehrere
  Aufgaben zusammenwerfen?
- **NA2 Befunde statischer Prüfwerkzeuge.** Was meldet ein statisches Prüfwerkzeug für diesen
  Stand? Das Ergebnis bringst du von außen mit.
- **NA3 Ungenutzter Code.** Gibt es Code, den nichts benutzt und der kein Einstiegspunkt ist?

### Schichten und Bereichstrennung (LY)

Ob die Grenzen im System halten.

- **LY1 Verlangte Trennung eingehalten.** Verlangt die Vorgabe Schichten oder getrennte
  Bereiche, hält der Code sie ein? Gilt, wenn die Vorgabe eine Trennung verlangt.
- **LY2 Zugriff an der Schnittstelle vorbei.** Greift ein Baustein in das Innere eines anderen,
  statt dessen Schnittstelle zu nehmen?

### Datenhaltung (DS)

Was das System dauerhaft aufhebt. Diese Punkte gelten, wenn das Projekt Daten dauerhaft hält.

- **DS1 Was dauerhaft gehalten wird.** Welche Daten werden wo und in welcher Form gespeichert,
  und ist jeder Speicher in der Vorgabe vorgesehen?
- **DS2 Gespeicherte Daten nach Schutzbedarf geschützt.** Liegen gespeicherte Geheimnisse und
  schützenswerte Daten nicht im Klartext, und kommen nur Berechtigte dran? Gilt, wenn das
  Projekt auch mit Geheimnissen umgeht.
- **DS3 Löschung nicht mehr gebrauchter Daten.** Ist festgelegt, wann gespeicherte Daten wieder
  verschwinden?

### Datentransport und Datenflüsse (DF)

Woher Daten kommen und wohin sie gehen.

- **DF1 Datenflüsse von Ein- zu Ausgängen.** Siehst du für jeden Eingang, wohin seine Daten
  gehen, und ist jeder Weg nach außen beschrieben?
- **DF2 Geheimnis verlässt den Weg.** Landet ein Geheimnis in Logs, Fehlermeldungen, Dateien
  oder Verbindungen, die nicht dafür gedacht sind? Gilt, wenn das Projekt mit Geheimnissen
  umgeht.
- **DF3 Eingaben von außen geprüft.** Wird jede Eingabe von außen auf Form und Größe geprüft,
  bevor sie benutzt wird? Gilt, wenn das Projekt Verbindungen annimmt oder ins Netz geht.

### Resilienz (RE)

Wie sich das System verhält, wenn etwas schiefgeht.

- **RE1 Ausfall der Gegenstelle.** Werden Ausfall, Zeitüberschreitung und Ablehnung eines
  entfernten Dienstes behandelt, ohne einen falschen Zustand zu hinterlassen? Gilt, wenn das
  Projekt ins Netz geht.
- **RE2 Fehler behandelt statt verschluckt.** Wird irgendwo ein Fehler still verschluckt?
- **RE3 Gemeinsamer Zustand bei Nebenläufigkeit.** Ist Zustand, den sich Threads, Prozesse oder
  Tasks teilen, gegen gleichzeitigen Zugriff geschützt? Gilt, wenn das Projekt nebenläufig
  arbeitet.
- **RE4 Größen, Verbindungen, Dauern begrenzt.** Haben Eingaben, Verbindungen und Wartezeiten
  Grenzen? Gilt, wenn das Projekt Verbindungen annimmt.
- **RE5 Geordneter Start und Ende.** Räumen Start und Ende auf und hinterlassen keinen halben
  Zustand?

### Sicherheit (SE)

Schutz an den Eingängen und Grenzen.

- **SE1 Jeder Eingang geschützt.** Verlangt jeder Eingang die vorgesehene Anmeldung oder
  Berechtigung? Gilt, wenn das Projekt Verbindungen annimmt.
- **SE2 Vertrauensgrenzen.** Wo endet Vertrauen, und wird an jeder Grenze geprüft, wer oder was
  herüberkommt?
- **SE3 Geeignete Verfahren für Transport, Zufall, Vergleich.** Ist der Transport
  verschlüsselt, ist Zufall für Geheimnisse kryptografisch, werden Geheimnisse in konstanter
  Zeit verglichen? Gilt, wenn das Projekt mit Geheimnissen umgeht.
- **SE4 Riskante Sprachmittel.** Wird Text als Code ausgeführt, eine Shell mit fremder Eingabe
  gefüttert oder werden Daten unsicher deserialisiert, ohne Absicherung?

### Lieferkette (SC)

Fremdpakete. Diese Punkte gelten, wenn das Projekt Fremdpakete benutzt.

- **SC1 Jedes Fremdpaket verlangt.** Wird jedes Paket gebraucht, und deckt die Vorgabe es ab?
  ainalyxr liest die Paketnamen aus den üblichen Paketdateien. Paketdateien, die es nicht liest, weil der
  Umfang sie ausschließt oder weil sie tiefer als zwei Ordner liegen, nennt es mit ihrer Stelle; ihre
  Pakete sind nicht mitgezählt.
- **SC2 Versionen festgelegt.** Ist jedes Paket auf eine Version festgelegt?
- **SC3 Keine bekannte Schwachstelle hoher Schwere.** Ist für eine benutzte Paketversion eine
  ernste Schwachstelle bekannt? ainalyxr hat keine Quelle für Schwachstellen; der Abgleich kommt
  von außen.

### Tests (TE)

Ob die Tests zeigen, was verlangt ist.

- **TE1 Test zu jeder prüfbaren Aussage.** Hat jede prüfbare Aussage der Vorgabe einen Test?
- **TE2 Tests prüfen das Verlangte.** Prüfen die Tests, was die Vorgabe verlangt, oder nur, was
  der Code halt tut? Gilt, wenn Tests da sind.
- **TE3 Testergebnis für diesen Stand.** Gibt es ein Testergebnis für genau diesen Stand, alle
  Tests bestanden? ainalyxr führt nichts aus; das Ergebnis kommt von außen.
- **TE4 Abdeckung gemessen und erreicht.** Ist für diesen Stand die Abdeckung der Zeilen gemessen,
  und erreicht sie das Ziel von 80 % (oder das höhere einer Zielumgebung)? Die Messung kommt von
  außen. Was ainalyxr ohne KI zu den Tests liest, etwa welche Quelldateien ein Test importiert, ist
  keine Abdeckung und wird nicht als solche gezeigt. Gilt, wenn Tests da sind.
- **TE5 Tests können Fehler finden.** Würde ein Fehler im getesteten Verhalten einen Test scheitern
  lassen? Ein Test, der Code nur ausführt, ohne ein Ergebnis zu prüfen, hebt die Abdeckung und
  findet nichts. Gilt, wenn Tests da sind.
- **TE6 Grenzfälle und Fehlerwege geprüft.** Prüfen die Tests Grenzwerte, falsche Eingaben und
  Fehlerwege, nicht nur den glatten Fall? Gilt, wenn Tests da sind.

### Gegenrichtung (UB)

Vom Code zurück zur Vorgabe: Tut der Code mehr als verlangt?

- **UB1 Jeder Baustein auf die Vorgabe rückführbar.** Dient jeder Baustein einer Aussage der
  Vorgabe?
- **UB2 Keine unverlangten Fähigkeiten.** Kann der Code etwas, das die Vorgabe nicht verlangt,
  etwa andere Programme starten oder Dienste erreichen, die keiner erwähnt hat?
- **UB3 Nichts ausdrücklich Ausgeschlossenes.** Tut der Code etwas, das die Vorgabe ausdrücklich
  ausschließt? Gilt, wenn die Vorgabe Ausschlüsse nennt.

### Dokumentation (DO)

Ob die Dokumentation und das Produkt zueinander passen, in beide Richtungen. Als Dokumentation
zählt jede Markdown-Datei im Wurzelordner oder unter `docs/` oder `doc/`, die keine Vorgabe ist;
du kannst eine mit Begründung herausnehmen. Die Runde zu diesen Punkten schickt keinen Code.

- **DO1 Jede Funktion beschrieben.** Ist jede Funktion, die das Produkt für seinen Nutzer hat, und
  jede angenommene Anforderung an sein Verhalten so beschrieben, dass ein Nutzer sie findet und
  versteht?
- **DO2 Nichts Beschriebenes fehlt im Produkt.** Beschreibt die Dokumentation etwas, das es im
  Produkt nicht oder anders gibt?

### Zielumgebung (EN)

Punkte der Zielumgebung, die du im Rahmen gewählt hast: EN… aus einem eigenen Katalog
oder SN1 bis SN5 aus einer eingebauten einfachen Lage. Eine Umgebung kann feste Punkte zur
Pflicht machen und eigene dazulegen. Einen Punkt abschalten kann sie nie. Hat ein Punkt eine
Regel, gleicht ainalyxr sie ohne KI mit dem Gelesenen ab. Ein Abgleich ist nie ein Urteil, und
„nichts gefunden“ heißt nie „eingehalten“.

## Wie Punkte zur Pflicht werden

Ein Punkt ist Pflicht, oder er informiert. Für die Freigaberegel zählen nur Pflichtpunkte.
Informierende Punkte beschreiben die Qualität, halten den Einsatz aber allein nicht auf.

Ein fester Punkt ist nur Pflicht, wenn er gilt, und dann, wenn eins davon zutrifft:

- **Schutzbedarf.** Bei normalem Schutzbedarf sind die Punkte zu Sicherheit, Geheimnissen,
  Verbindungen nach außen, Fremdpaketen, ungewolltem Verhalten und dem Testergebnis für den
  Stand Pflicht: CX2, DS2, DF2, DF3, SE1, SE3, SC1, SC3, TE3, UB2 und UB3. Bei hohem Schutzbedarf
  kommen Datenflüsse, Datenhaltung, Resilienz, Vertrauensgrenzen, die Güte der Tests mit Abdeckung und
  Tiefe, die Rückführbarkeit auf die Vorgabe und die Dokumentation dazu, bis zu 31 Punkte.
- **Bedrohungsannahme.** Bei „feindliche Quelle“ werden NA3, SE4 und SC2 bei jedem Schutzbedarf
  Pflicht. Ungenutzter Code, riskante Sprachmittel und offene Versionen sind dann mögliche
  Verstecke, nicht bloß Schlamperei.
- **Zielumgebung.** Die gewählte Umgebung kann jeden festen Punkt zur Pflicht machen.

Architektur und Wartbarkeit (MA, MI, NA, LY2, RE5) informieren bei jedem Schutzbedarf, außer
Bedrohungsannahme oder Umgebung sagen etwas anderes.

GD0 ist immer Pflicht. Aussagen der Vorgabe sind nach ihrer Art Pflicht:

| Art | normal | hoch |
| --- | --- | --- |
| Ausschluss | Pflicht | Pflicht |
| Sicherheit und Geheimnisse | Pflicht | Pflicht |
| Verhalten | informiert, außer du kennzeichnest sie als tragend | Pflicht |
| Test, den die Vorgabe verlangt | informiert | Pflicht |
| Stack, Verteilung, Konvention | informiert | informiert |

Bei normalem Schutzbedarf kennzeichnest du vor dem Annehmen mindestens eine Verhaltensaussage
als tragend. Sonst hätte die Frage „Tut es, was verlangt ist?“ keinen Pflichtpunkt. Eine Art so
zu ändern, dass eine Aussage keine Pflicht mehr ist, braucht eine Begründung. Eine Aussage zu
streichen auch.

Einen Pflichtpunkt abwählen geht nicht. „Nicht anwendbar“ und „Restrisiko akzeptiert“ sind
Urteile, jedes mit einer Begründung, die im Prüfbogen steht.

## Urteile und Freigaberegel

Jeder Prüfpunkt hat eins von sechs Urteilen: offen, automatisch belegt, erfüllt, nicht erfüllt,
nicht anwendbar, Restrisiko akzeptiert. Jeder Befund hat eins von fünf: offen, stimmt, stimmt
nicht, braucht einen Test, unerheblich. Für „stimmt nicht“ und „unerheblich“ ist künftig eine
Begründung nötig. Frühere Urteile bleiben erhalten. Ein Befund, der stimmt, sperrt
„erfüllt“ bis zur bestätigten Behebung. Danach braucht es ein neues Punkturteil.
Eine [KI-Gegenprüfung](handbuch.md#einen-befund-gegenprüfen-lassen) ändert kein Urteil.

Für „Darf“ braucht jeder Pflichtpunkt ein aktuelles Urteil. Er muss erfüllt, begründet nicht anwendbar oder mit begründetem Restrisiko akzeptiert sein. Entscheidende Sachfragen zu Rahmen und Einstufung müssen geklärt und die betroffenen Festlegungen erneut bestätigt sein. Im Abschluss kannst du „Darf nicht“ auch bei offenen Punkten wählen. Beide Entscheidungen brauchen eine Begründung.

## Was „unauffällig“ heißt

Damit du das Offensichtliche nicht Punkt für Punkt beurteilen musst, lassen sich unauffällige
Punkte einer Gruppe gesammelt bestätigen. Unauffällig ist ein Punkt, wenn alles davon stimmt:

1. er ist keine Pflicht;
2. ainalyxr hat ihn automatisch aus dem Gelesenen belegt, nicht allein aus einer KI;
3. keine Antwort einer KI behauptet an ihm eine Abweichung;
4. kein Befund an ihm ist offen, stimmt oder braucht einen Test;
5. der Beleg gilt für den jetzigen Stand.

Ein Befund an einem anderen Punkt derselben Gruppe hält das gesammelte Bestätigen nicht auf. Er
hält nur seinen eigenen Punkt heraus. Pflichtpunkte, Abweichungen und offene Punkte werden immer
einzeln beurteilt.

Heute belegt ainalyxr nur MI2 (kein Importkreis) automatisch. Praktisch ist MI2 also der einzige
Punkt, der unauffällig sein kann.

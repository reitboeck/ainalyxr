# Fünf Prüfpunkte an einem Werkstattauftrag

[English](../../en/engineering/pruefbeispiele.md) | [Deutsch](pruefbeispiele.md)

**Stufe 3 · Redaktioneller Entwurf vom 26.12.2026.** Diese Muster gehören zum
[Konzept für die Prüfunterstützung](pruefunterstuetzung.md). Die App verwendet den Auftrag, die fünf Beispiele und die Auflösungen
im Handbuch und an den Prüfpunkten. Die Prüffragen und Kriterien stammen aus dem
[festen Katalog](katalog.md). Die Regeln für offene Sachfragen und Testbelege
entsprechen den [Entscheidungen 106 und 107](entscheidungen.md#106-fachliche-unterstützung-beim-prüfen).
Die Fälle, Fundstellen und Testberichte sind erfunden.

## Dein Auftrag

Eine Werkstatt möchte ihre Aufträge künftig digital verwalten.
Ein Teammitglied klickt bei Auftrag 42 auf „Abschließen“. Kurz darauf sieht es
„Auftrag abgeschlossen“. Ob die Meldung auch die Leitstelle erreicht hat,
ist eine zweite Frage.

Bei GD0 legst du fest, welche Vorgaben für die Prüfung zählen. Die Werkstatt
hat die folgenden Aussagen einzeln angenommen. So lassen sich etwa Speichern
(GD4) und Zustellen (GD2) getrennt beurteilen. Die Kennungen gelten nur hier.

| Kennung | Auszug aus der Vorgabe für dieses Beispiel |
| --- | --- |
| GD1 | Nur Mitglieder des zuständigen Teams dürfen einen offenen Auftrag abschließen. |
| GD2 | Die interne Leitstelle soll genau eine Abschlussmeldung je Auftrag erhalten. |
| GD3 | Sieben Tage nach bestätigter Annahme sind die Einträge beim nächsten täglichen Bereinigungslauf aus allen dauerhaften Kopien des Versandbuchs zu entfernen. |
| GD4 | Jeder Abschluss bleibt gespeichert. |
| GD5 | Solange die Annahme einer Meldung ungewiss ist, muss das erkennbar sein. |
| GD6 | Das Versandbuch hält Auftragsnummer, Zeitpunkt und Ergebnis fest. |

Die sieben Tage gelten nur in diesem Beispiel. Sie sagen nichts über die
Aufbewahrung der Aufträge selbst aus. Im Beispiel gilt normaler Schutzbedarf,
die Anwendung geht selbst ins Netz (S3) und hält Daten dauerhaft (S5).
Ein eigener Zielkatalog kann weitere Punkte zur Pflicht machen.

Die Kürzel L2 (Funktionen), L5 (Bausteine), L7 (Beziehungen) und L8
(Außenwirkungen) führen zu Aussagen der KI im Lagebild. Du kannst direkt
bei einer Stelle im Code beginnen. Prüfe bei jeder Aussage, was die Stelle
wirklich zeigt. Auch ein passendes Zitat kann zu einer falschen Folgerung führen.

| Wenn du dich fragst … | Lies zuerst | Bedeutung im Beispiel |
| --- | --- | --- |
| Warum muss die Oberfläche das Datenbankformat kennen? | [MI3 · Schnittstellen](#mi3) | informierend |
| Wer darf Auftrag 42 tatsächlich abschließen? | [SE2 · Vertrauensgrenzen](#se2) | informierend |
| Ist mit dem Eintrag auch seine Kopie weg? | [DS3 · Löschung](#ds3) | informierend, Test erforderlich |
| Was passiert, wenn die Antwort der Leitstelle ausbleibt? | [RE1 · Ausfall](#re1) | informierend, Test erforderlich |
| Warum bekommt noch jemand die Meldung? | [UB2 · Unverlangte Fähigkeiten](#ub2) | Pflicht |

Lies zunächst nur die Frage und die beiden Varianten. Welche Beobachtung würde
dein Urteil ändern? Danach kannst du den Prüfweg auf dein Projekt übertragen.
Ein einzelner untersuchter Weg reicht für ein Urteil über das ganze Projekt nur
dann, wenn er tatsächlich den gesamten relevanten Umfang abdeckt.

## MI3

**Sind die Schnittstellen zwischen den Bausteinen schmal?**

**Kriterium für „erfüllt“**

> Bausteine benutzen einander über wenige, klar umrissene Funktionen oder Klassen.

Gilt immer. Im festen Katalog bei normalem und hohem Schutzbedarf informierend.
Belegart AK. ainalyxr liefert Anhaltspunkte, du beurteilst ihre Bedeutung.

### Was muss die Oberfläche wissen?

Eine Schnittstelle ist die vereinbarte Art, wie ein Baustein den anderen benutzt.
Beim Klick auf „Abschließen“ kennt die Oberfläche die Auftragsnummer. Muss sie
auch wissen, wie der andere Baustein intern Aufträge speichert? Je mehr solche
Einzelheiten sie kennen muss, desto häufiger zwingt eine Änderung im Inneren
auch die Oberfläche zur Anpassung. Das nennt man Kopplung.

| Gleicher Klick | Was die Oberfläche an den Baustein für Aufträge übergibt |
| --- | --- |
| Variante A | Die Auftragsnummer. Der Baustein führt den Abschluss durch und meldet das Ergebnis zurück. |
| Variante B | Einen Satz von Änderungen mit internen Feldnamen, Statuscodes und der Reihenfolge der Schreibvorgänge. |

Beide Varianten brauchen nur einen Aufruf. Stell dir vor, der Baustein
speichert den Abschluss künftig mit einem Datum. Bisher stand im Feld
„Status“ die Zahl 3. In A kann die Oberfläche weiterhin „Auftrag 42 abschließen“
anfordern. In B muss sie nun wissen, welches Datum sie in welches Feld schreibt.
Die Zahl der Aufrufe allein verrät diesen Unterschied nicht.

### So gehst du im eigenen Projekt vor

1. Wähle eine fachliche Aktion. Suche im Lagebild unter L5 die beteiligten
   Komponenten und unter L7 ihre Beziehungen. Prüfe die Zuordnung an den Dateien.
2. Lies den Aufruf und die aufgerufene Funktion. Notiere, welche Angaben der
   Aufrufer liefern und welche Rückgabewerte er auslegen muss.
3. Suche einen zweiten Aufrufer, etwa einen Hintergrundauftrag. Wiederholt er
   dieselbe interne Schrittfolge? Prüfe auch andere Grenzen zwischen Bausteinen.

**Gegenprobe.** Ein gemeinsamer Statusname kann Teil einer vereinbarten
Schnittstelle sein. Suche die Vereinbarung und vergleiche sie mit der
Speicherung. Kann der Baustein seine internen Felder umbenennen und nach außen
denselben Wert liefern? Ob Dateien sich über mehrere Schritte gegenseitig importieren
(MI2), beantwortet diese Frage nicht. Auch ungeklärte Importe begrenzen die Aussage.

### Was trägt dein Urteil?

Für A spricht die klar abgegrenzte Aufgabe. Bei B spricht die Abhängigkeit von
internen Schreibschritten gegen eine schmale Schnittstelle. Begründe an Aufruf
und Gegenstelle, welches Wissen zwischen den Bausteinen geteilt wird.

**Frage an die Architekturverantwortlichen**

> Welche Angaben garantiert der Auftragsbaustein seinen Aufrufern auch dann,
> wenn sich sein Speicherformat ändert?

**Zum Übertragen.** Ein anderer Baustein bietet zehn getrennte Leseoperationen.
Die Oberfläche nutzt davon zwei. Welche Informationen fehlen dir für MI3?
[Zur Auflösung](#selbstkontrolle)

## SE2

**Wo liegen die Vertrauensgrenzen, und was geschieht an jeder?**

**Kriterium für „erfüllt“**

> An jeder Vertrauensgrenze wird geprüft, wer oder was herüberkommt.

Gilt immer. Im festen Katalog bei normalem Schutzbedarf informierend, bei hohem
Pflicht. Belegart KM. Du musst die Grenze und die Wirkung der Prüfung selbst
beurteilen. Die KI kann dir helfen, mögliche Übergänge zu finden.

### Wer sagt, zu welchem Team du gehörst?

Team Nord ist für Auftrag 42 zuständig. Lea ist angemeldet. Darf sie den
Auftrag abschließen? Ihre Anmeldung beantwortet, wer sie ist. GD1 verlangt
zusätzlich die Zugehörigkeit zu Team Nord.

Eine Vertrauensgrenze liegt dort, wo der Empfänger entscheiden muss, welche
Angaben er von der anderen Seite übernehmen kann. Hier wechselt die Information
vom Rechner der Benutzerin zum Dienst, der Aufträge ändern darf.

| Gleiche Meldung „Team Nord“ | Woher der Auftragsdienst Leas Team kennt |
| --- | --- |
| Variante A | Er ordnet Leas bestätigter Identität die Mitgliedschaft aus dem zuständigen Teamverzeichnis zu. |
| Variante B | Er übernimmt die Teamangabe aus dem ausgefüllten Formular. |

In beiden Fällen vergleicht der Dienst „Nord“ mit dem zuständigen Team des
Auftrags. Der Vergleich in B belegt nur, dass zwei Angaben übereinstimmen.
Welche davon bescheinigt Leas Mitgliedschaft?

### So gehst du im eigenen Projekt vor

1. Zeichne einen Weg vom Eingang bis zur Wirkung nach. Markiere jeden Wechsel
   zwischen Personen, Programmen und Diensten. Bei SE2 können Namensfunde
   zu Eingängen, Netz und Schreibvorgängen sowie Aussagen der KI zu Außenwirkungen in L8 den Anfang
   liefern. Sie ergeben noch keine vollständige Liste der Grenzen.
2. Schreibe für jeden Übergang auf, wer etwas behauptet, wer dafür zuständig
   ist und worauf sich der Empfänger verlässt. Unterscheide die Identität
   der Person, ihre Berechtigung und das betroffene Objekt.
3. Suche die Entscheidung vor der Änderung. Was passiert, wenn die Zuordnung
   fehlt? Prüfe auch andere Eingänge, etwa einen Sammelimport, und den Weg
   vom Auftragsdienst zur Leitstelle.

**Gegenprobe.** Vielleicht prüft ein vorgeschalteter Dienst die Mitgliedschaft
und leitet nur bestätigte Angaben weiter. Kläre, ob das für jeden betrachteten
Eingang gilt. Aus dem Namen eines Felds kannst du das nicht ableiten.

### Was trägt dein Urteil?

Für den untersuchten Weg in A brauchst du die Herkunft der Identität, die
Teamzuordnung und die Stelle, an der der Dienst die Änderung erlaubt oder
abweist. Ist B die einzige Prüfung und kann das Formular die Teamangabe frei
setzen, ist die Mitgliedschaft an dieser Grenze unbelegt. Ein ausgeblendeter
Knopf ändert daran nichts. Ist die vorgeschaltete Prüfung unklar, benenne die
Lücke.

**Frage an die Verantwortlichen für Anmeldung und Betrieb**

> Wer bestätigt die Mitgliedschaft für diesen Aufruf, und woran kann ich
> erkennen, dass dieselbe Prüfung auch für den Sammelimport gilt?

**Zum Übertragen.** Ein Hintergrunddienst verarbeitet nachts eine Datei mit
Abschlüssen. Niemand ist am Bildschirm angemeldet. Wo beginnt deine Prüfung?
[Zur Auflösung](#selbstkontrolle)

## DS3

**Werden Daten entfernt, wenn sie nicht mehr gebraucht werden?**

**Kriterium für „erfüllt“**

> Für jede dauerhafte Ablage ist geregelt, wann ihre Daten entfernt werden.

Gilt, wenn Daten dauerhaft gespeichert werden (S5 „ja“). Im festen Katalog bei normalem Schutzbedarf informierend,
bei hohem Pflicht. Belegart T. Du brauchst die Regel für jede Ablage und einen
passenden Testbeleg von außen.

### Wann sind die sieben Tage vorbei?

Der Auftrag wurde am Montag, dem 2. März 2026, abgeschlossen. Die Leitstelle hat
die Meldung am Mittwoch, dem 4. März, um 10 Uhr bestätigt. Die Bereinigung
läuft täglich um 2 Uhr. Alle Zeitangaben im Beispiel beziehen sich auf dieselbe
Zeitzone.

Nach GD3 endet die Frist am 11. März um 10 Uhr. Die nächste Bereinigung ist
am **12. März um 2 Uhr**. Entscheidend ist die bestätigte Annahme. Der
Abschluss zwei Tage zuvor startet die Frist noch nicht.

| Nach der Bereinigung | Was der Test für Auftrag 42 zeigt |
| --- | --- |
| Variante A | Der Eintrag fehlt im Versandbuch und in dessen dauerhafter Suchkopie. |
| Variante B | Der Eintrag fehlt im Versandbuch. Die Suchkopie enthält ihn weiterhin. |

In der Anzeige fehlt der Eintrag in beiden Varianten. Erst der Blick
auf die zweite Ablage unterscheidet die Ergebnisse.

### So gehst du im eigenen Projekt vor

1. Beginne mit den Ablagen aus DS1. Vergleiche die von ainalyxr gefundenen
   Schreibstellen mit den Aussagen der KI zu Außenwirkungen in L8. Ergänze extern verwaltete Kopien
   mit dem Betrieb. Prüfe, ob die Liste der Ablagen vollständig ist.
2. Ordne jeder Ablage die gültige Vorgabe, den Fristbeginn und die vorgesehene
   Entfernung zu. Halte auch fest, was bei fehlender Bestätigung ungeklärt
   bleibt. Übernimm die Beispielfrist niemals für ein anderes Projekt.
3. Vergleiche die Regel mit dem Bereinigungsweg. Fordere einen Testbericht
   für die geprüfte Fassung an. ainalyxr führt den Test nicht aus.

**Gegenprobe.** Eine Suche liefert keinen Treffer mehr. Wurde der Eintrag
entfernt oder blendet die Suche ältere Einträge aus? Ein Beleg muss diese
beiden Erklärungen unterscheiden können.

### Was trägt dein Urteil?

So könnte ein externer Beleg für Variante A aussehen.

| Angabe | Fiktiver Testbericht |
| --- | --- |
| Quelle | Testprotokoll der Betriebsgruppe, Fall L-17 |
| Geprüfter Stand | Werkstatt 2.4, Build 81 mit täglicher Bereinigung und Suchkopie |
| Ergebnis | Unmittelbar vor dem Lauf am 12. März um 2 Uhr war der Eintrag in beiden Ablagen vorhanden. Das Laufprotokoll weist die Entfernung aus beiden aus. Direkt danach fehlte der Eintrag bei der Prüfung beider Ablagen ohne Suchfilter. Der Auftrag selbst blieb erhalten. |

Prüfe zuerst, ob Build 81 mit dieser Konfiguration zum geöffneten Stand gehört.
Der Bericht trägt die Aussage für diesen Fall in den zwei geprüften Ablagen. Weitere dauerhafte
Kopien oder andere Datenarten bleiben gesondert zu prüfen. B widerspricht GD3
für die Suchkopie. Fehlt im Bericht jede Angabe dazu, bleibt gerade diese Frage
offen.

**Frage an Betrieb und Datenverantwortliche**

> Welche Kopien des Versandbuchs gibt es für diese Fassung, und wo ist die
> Entfernung aus jeder einzelnen nachgewiesen?

**Zum Übertragen.** Für Auftrag 43 ist bis heute keine Bestätigung eingegangen.
Darfst du aus GD3 auf unbegrenzte Aufbewahrung schließen?
[Zur Auflösung](#selbstkontrolle)

## RE1

**Wie verhält sich das System, wenn die Gegenstelle ausfällt oder ablehnt?**

**Kriterium für „erfüllt“**

> Ausfall, Zeitüberschreitung und Ablehnung der Gegenstelle sind behandelt und hinterlassen keinen falschen Zustand.

Gilt, wenn die Anwendung selbst Netzverbindungen aufbaut (S3 „ja“). Im festen Katalog bei normalem Schutzbedarf informierend,
bei hohem Pflicht. Belegart T. Für das Urteil brauchst du einen passenden
Testbeleg von außen.

### Was weiß die Werkstatt nach zehn Sekunden?

Auftrag 42 ist gespeichert. Die Anwendung hat die Meldung verschickt. Zehn
Sekunden später hört sie auf, auf eine Antwort zu warten. Diese Zeitgrenze nennt
man Timeout. Die Gegenstelle ist hier der Dienst der Leitstelle.

| Gleiche Beobachtung in der Werkstatt | Was bei der Leitstelle geschah |
| --- | --- |
| Variante A | Die Meldung kam nie an. |
| Variante B | Die Leitstelle hat die Meldung angenommen. Die Antwort ging verloren. |

„Keine Antwort“ passt zu beiden Varianten. Wer jetzt „zugestellt“ meldet,
liegt in A falsch. Wer ohne weitere Prüfung erneut meldet, kann in B einen
zweiten Eintrag erzeugen. GD5 verlangt, dass die Ungewissheit erkennbar bleibt.
Nach GD2 muss die Leitstelle am Ende genau eine Meldung erhalten.

### So gehst du im eigenen Projekt vor

1. Wähle eine Netzverbindung aus den gelesenen Stellen und vergleiche sie
   mit den Außenwirkungen im Lagebild (L8). Folge dem Weg vom Speichern des Auftrags bis zu der Anzeige, die
   das Team nach einem Fehler sieht.
2. Trenne den Zustand des Auftrags vom Zustand seiner Meldung. Wer speichert
   welchen Zustand? Wo steht, was bei einer Ablehnung geschehen soll?
3. Prüfe getrennt, was bei einem Ausfall, bei ausbleibender Antwort und bei
   ausdrücklicher Ablehnung passiert. Verfolge auch die nächste Aktion. Kann
   ein späterer Versuch einen zweiten Eintrag erzeugen?

**Gegenprobe.** Ein Fehler wird protokolliert. Lies weiter bis zur Speicherung
und zur Anzeige. Ein Fehlerprotokoll und eine anschließende Erfolgsmeldung
können im selben Ablauf vorkommen.

### Was trägt dein Urteil?

Ein externer Testbericht sollte den beobachteten Zustand auf beiden Seiten
erkennen lassen. Hier ist ein Ausschnitt aus dem erfundenen Testprotokoll
der Betriebsgruppe für **Werkstatt 2.4, Build 81 mit Leitstelle 3.2**.
Jeder Fall beginnt mit einem eigenen offenen Auftrag.

| Fall | Ergebnis laut Protokoll |
| --- | --- |
| V-10 · Dienst nicht erreichbar | Auftrag blieb abgeschlossen, Versand offen. Nach Wiederverbindung genau ein Eintrag in der Leitstelle. |
| V-11 · Antwort nach Annahme verloren | Anzeige „Annahme ungeklärt“. Nach Abgleich der Meldungsnummer ein bestätigter Eintrag auf beiden Seiten, keine zweite Meldung. |
| V-12 · Leitstelle lehnt ab | Auftrag blieb abgeschlossen, Anzeige „abgelehnt“, kein Eintrag in der Leitstelle. Der weitere Verlauf wurde nicht geprüft. |

Vergleiche zuerst die getesteten Fassungen und die Konfiguration mit deinem Einsatz.
V-12 belegt die unmittelbare Ablehnung. Ob die Werkstatt danach noch GD2
erfüllen kann, ist offen. Halte die Frage fest, bevor du über diesen Weg
urteilst.

**Frage an Fachbereich und Betrieb**

> Wer bearbeitet eine abgelehnte Meldung, und welcher Test zeigt, dass sie
> nach der Korrektur genau einmal ankommt?

**Zum Übertragen.** Nach einem Timeout startet die Anwendung neu. Danach
zeigt sie „Alle Meldungen zugestellt“. Welchen Zustand möchtest du zusätzlich
sehen? [Zur Auflösung](#selbstkontrolle)

## UB2

**Hat der Code Fähigkeiten, die die Vorgabe nicht verlangt?**

**Kriterium für „erfüllt“**

> Der Code kann nichts, was die Vorgabe nicht verlangt.

Gilt immer und ist bei beiden Schutzbedarfen Pflicht. Belegart AK.
ainalyxr nennt mögliche Fähigkeiten. Du ordnest sie dem Auftrag zu.

### Warum erhält die Statistikstelle eine Kopie?

GD2 verlangt eine Meldung an die interne Leitstelle. Beginne beim Code,
der die Meldung verschickt. Welche Empfänger findest du dort und welche
Anforderung verlangt den Versand an jeden einzelnen?

| Gleicher Abschluss von Auftrag 42 | Welche Empfänger der Code bedient |
| --- | --- |
| Variante A | Die Meldung geht an die interne Leitstelle. |
| Variante B | Dieselbe Meldung geht zusätzlich an einen Statistikdienst. |

GD2 erklärt den Weg zur Leitstelle. Es steht dort nichts über die
Statistikstelle. Eine erfolgreiche Zustellung an die Leitstelle wäre also
in beiden Fällen möglich. Genau deshalb reicht eine Prüfung der verlangten
Funktion allein nicht aus.

### So gehst du im eigenen Projekt vor

1. Prüfe bei GD0, welche Dateien den Auftrag bestimmen und ob die Annahme
   aktuell ist. Lies auch den Wortlaut. Eine noch offene Auswahl, gekürzte
   Texte oder eine Lücke in der Zerlegung können die Suche begrenzen.
2. Beginne mit einem konkreten Hinweis auf einen Programmstart, eine
   Verbindung, einen Eingang, eine Schreibstelle oder ein mögliches Geheimnis.
   Ergänze aus dem Lagebild die Funktionen ohne zugeordnete Vorgabe in L2
   und die Außenwirkungen in L8. Prüfe, ob das Lagebild dieselben Vorgaben
   kannte. Sieh auch nach Funktionen, die in diesen Listen fehlen.
3. Verfolge für jeden Kandidaten Auslöser, tatsächliche Wirkung und Empfänger.
   Suche im angenommenen Maßstab die passende Stelle. Eine bei GD0
   ausgeschlossene Ideensammlung kann den zusätzlichen Versand nicht
   rechtfertigen.

**Gegenprobe.** Zwei Zielnamen können denselben Dienst bezeichnen. Vielleicht
ist das zweite Ziel eine Ersatzadresse der Leitstelle, die nur bei Ausfall
verwendet wird. Vergleiche die Bedingungen im Code mit der Zuordnung der
Adressen im Betrieb. Eine Fundstelle mit einem Namen beweist keinen zweiten
Empfänger.

### Was trägt dein Urteil?

| Beobachtung | Schluss für diesen Weg |
| --- | --- |
| Die zweite Adresse gehört nachweislich zur selben Leitstelle und dient nur der vereinbarten Zustellung. | Der zweite Name allein begründet keinen Befund zu UB2. Den Umgang mit Wiederholungen prüfst du bei RE1. |
| Der Code sendet zusätzlich an einen eigenständigen Statistikdienst. Keine Anforderung im vollständigen Maßstab deckt diesen Versand. | Die zusätzliche Fähigkeit spricht gegen „erfüllt“. Halte die Stelle im Code und den geprüften Maßstab fest. |
| Die Zuordnung der Adressen fehlt oder die Vorgabe ist unvollständig. | Die Frage bleibt offen. Beschreibe, welche Angabe zwischen den beiden Erklärungen entscheidet. |

Auch ohne ausdrückliches Verbot ist eine zusätzliche Fähigkeit zu prüfen,
für die der Auftrag keine Grundlage bietet. Gibt es ein Verbot, prüfe
zusätzlich UB3.

**Frage an Auftraggeber und Betrieb**

> Wozu dient dieser zweite Versandweg und wer empfängt die Meldung? Welche Stelle
> der angenommenen Vorgabe verlangt ihn?

**Zum Übertragen.** Eine Exportfunktion ist nur über das Wartungsmenü
erreichbar. Sie wurde noch nie benutzt. Was musst du für UB2 klären?
[Zur Auflösung](#selbstkontrolle)

## Selbstkontrolle

Vergleiche deine Überlegung mit den Hinweisen. Eine andere Formulierung ist
genauso gut, wenn du den entscheidenden Unterschied benennen kannst.

| Zurück zur Frage | Woran du erkennst, dass deine Begründung trägt |
| --- | --- |
| [MI3](#mi3) | Was tun die zwei genutzten Operationen? Müssen die Aufrufer interne Felder und Abläufe kennen? Betrachte auch andere Aufrufer. Weder zehn angebotene noch zwei verwendete Operationen liefern allein ein Urteil. |
| [SE2](#se2) | Beginne beim Übergang von der Datei zum Hintergrunddienst. Wer hat die Abschlüsse autorisiert? Wie wird beim Einlesen geprüft, für welche Aufträge diese Autorisierung gilt? Die Anmeldung am Bildschirm entfällt, die Entscheidung nach GD1 bleibt. |
| [DS3](#ds3) | Ohne Bestätigung liefert GD3 keinen Fristbeginn. Damit fehlt auch die Grundlage für die Behauptung, unbegrenzte Aufbewahrung sei vereinbart. Kläre die Regel für ausstehende und abgelehnte Meldungen und frage nach einem Test dieses Falls. |
| [RE1](#re1) | Vergleiche den gespeicherten Versandstand vor und nach dem Neustart mit dem Eingang bei der Leitstelle. Ein leerer Arbeitsvorrat könnte auch bedeuten, dass der offene Auftrag zur Übermittlung verloren ging. |
| [UB2](#ub2) | Prüfe, ob die ausgelieferte Fassung den Export ermöglicht, wer ihn auslösen kann, welche Daten er wohin überträgt und welche Anforderung ihn verlangt. Eine Nutzungshistorie beantwortet die Frage nach der Fähigkeit nicht. |

## Was du nach der Prüfung weitergeben kannst

Stell dir vor, du hast für die Werkstatt die Testberichte L-17 und V-10 bis
V-12 gelesen. Der Betrieb hat die zweite Adresse noch nicht zugeordnet. Du kannst
jetzt drei verschiedene Aussagen machen.

- **Belegt für den untersuchten Fall.** L-17 dokumentiert die fristgerechte
  Entfernung des Eintrags aus den zwei genannten Ablagen in Build 81.
- **Noch zu prüfen.** Bei V-12 fehlt der Weg nach der Ablehnung. Du brauchst
  das erwartete Verhalten und ein Testergebnis für diesen Weg.
- **Entscheidend für UB2.** Vom Zweck der zweiten Adresse hängt ab, ob eine
  zusätzliche Fähigkeit vorliegt. Bis zur Klärung kannst du UB2 nicht als
  erfüllt beurteilen. Diese Unklarheit macht L-17 nicht wertlos.

Die Frage zum zweiten Ziel betrifft die Anwendung der Werkstatt. Ob du
Quelltext oder Testberichte an ein Modell geben darfst, ist eine eigene
Entscheidung. Ist diese Erlaubnis ausdrücklich ungeklärt oder verneint,
halte die betroffene Anfrage zurück. Du kannst die Dateien lokal lesen und
die Frage an den Betrieb vorbereiten.

Halte fest, weshalb eine Frage für einen Punkt entscheidend ist. Begründe
eine spätere Klärung oder Herabstufung und nenne bei Bedarf den Nachweis.
Eine KI-Antwort allein erledigt keine Frage. Für „erfüllt“ bei DS3 und RE1
brauchst du externe Testbelege. Ordne Quelle und geprüften Stand zu, beurteile
jedes Ergebnis für seinen Bereich und bestätige die vollständige Abdeckung je
Punkt. Entscheidende Lücken, Fehlschläge oder Widersprüche sind vorher zu klären.
Ältere Urteile ohne nachweisbare Testangaben sind vor erneuter Verwendung neu
zu beurteilen. Ein nachträglich überholtes „erfüllt“ lebt durch eine Auskunft
nicht wieder auf. Prüfe den Punkt erneut und entscheide auch über einen darauf
gestützten Abschluss neu.

Für den Bericht genügt bei einer offenen Frage der betroffene Punkt mit der
Auswirkung. Übernimm den Fragetext nur in einer ausdrücklich freigegebenen
Kurzfassung. Der vollständige Verlauf gehört in die lokale Prüfung und ins
ausdrücklich erstellte Projekt-ZIP.

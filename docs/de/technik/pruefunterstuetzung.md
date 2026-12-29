# Wie ainalyxr beim Prüfen helfen soll

[English](../../en/engineering/pruefunterstuetzung.md) | [Deutsch](pruefunterstuetzung.md)

**Stufe 2 · Fachliches und didaktisches Konzept, 26.12.2026.**
Die [Bestandsaufnahme](pruefablauf.md) beschreibt den Ausgangspunkt. [Entscheidung 106](entscheidungen.md#106-fachliche-unterstützung-beim-prüfen) setzt den Rahmen. Die folgenden Abläufe, Formulierungen und Beispiele sind Entwürfe für
die Ausarbeitung. Den Stand der umgesetzten Hilfen beschreibt die [Architektur](pruefunterstuetzung-architektur.md).

## Was ein Prüfer lernen soll

Am Ende einer Prüfung kann der Prüfer jemand anderem erklären, was das System
tun soll, welchen Teil er geprüft hat, worauf sein Urteil beruht und wo seine
Kenntnis endet. Wer eine Lücke erkennt und eine beantwortbare Frage an die
richtige Stelle richtet, hat einen wesentlichen Teil der Prüfung geleistet.

Der geführte Weg setzt voraus, dass man eine Datei öffnen, eine Funktion lesen
und einem einfachen Aufruf folgen kann. Begriffe wie Kopplung, Vertrauensgrenze
oder Aufbewahrungsfrist werden dort erklärt, wo man sie zum Entscheiden braucht.
Fachfremde können Einsatz, Verantwortliche und Vorgaben zusammentragen und
Fragen weitergeben. Daraus folgt keine technische Prüfbefugnis. Auch erfahrene
Entwickler können bei einzelnen Themen dieselbe Unterstützung benötigen.

### Verstehen, Lernen und Anwenden

[Entscheidung 108](entscheidungen.md#108-verstehen-lernen-und-anwenden)
ordnet die Hilfe nach dem Anliegen des Prüfers. **Verstehen** erklärt kurz
an der Frage, **Lernen** vertieft sie mit einem erfundenen Beispiel und
**Anwenden** führt zu den Belegen im eigenen Projekt und wieder zurück.
Jede Ebene ist einzeln zugänglich. „Anwenden“ nutzt zunächst das vorhandene
Material und die heutigen Rückfragen. Ein neuer Aufruf ist dafür nicht nötig.

### Von der Orientierung zur eigenen Beurteilung

| Situation | Unterstützung | Ergebnis in den Worten des Prüfers |
| --- | --- | --- |
| Ich finde den nächsten Schritt nicht. | Vorhandene Leiste mit Grund und Voraussetzung verwenden. | „Dazu muss ich zuerst den Einsatzort kennen.“ |
| Ich verstehe den Begriff nicht. | Kurze Erklärung und ein vertrauter Vorgang, lokal lesbar. | „Ich kann benennen, wer über welche Daten entscheidet.“ |
| Ich weiß nicht, wo ich beginnen soll. | Vom Vorgang zur konkreten Datei, Vorgabe oder zuständigen Stelle führen. | „Hier suche ich die Durchsetzung dieser Regel.“ |
| Ich kann das Ergebnis nicht einschätzen. | Tragfähigen Beleg und plausiblen, aber unzureichenden Beleg gegenüberstellen. | „Der Fund zeigt nur diesen Aufruf. Der Fehlerweg fehlt.“ |
| Mir fehlt eine entscheidende Auskunft. | Eine präzise Sachfrage festhalten und unabhängige Arbeit anbieten. | „Der Betrieb muss den Zustand nach dem Abbruch für diese Version nachweisen.“ |

Beim ersten Projekt den geführten Einstieg anbieten. Überspringen, später
wiederaufnehmen und einzelne Themen aufklappen sind gleichwertige Wege.
Kein Einstufungstest, kein dauerhaftes Erfahrungsprofil, keine Prüfung der
Lesedauer. Das Anzeigen oder Schließen einer Erklärung erzeugt keinerlei
Bestätigung, Urteil, Versand oder Erledigung. Der Maßstab bleibt für alle gleich.

## Lokal beginnen

Vor der ersten Modellfrage reicht ein Gespräch mit dem Prüfer in Alltagssprache.
Die Antwort kann eine bekannte Angabe, eine Vermutung oder eine offene Frage
sein. Vermutungen werden vor der Verwendung ausdrücklich überprüft. Beispiele
bleiben außerhalb der Antwortfelder. Keine Personendaten oder echten Geheimnisse
als Übungsmaterial anfordern.

| Frage im Gespräch | Vertiefung bei Bedarf | Wofür die Antwort gebraucht wird |
| --- | --- | --- |
| Was soll jemand mit dem Produkt erledigen können? | Woran würde er merken, dass der Auftrag verfehlt wurde? Was darf das Produkt ausdrücklich nicht tun? | Auftrag, S1, Herkunft des Solls, später GD0 und UB |
| Wer nutzt es, wo läuft es und wer betreibt es? | Welche anderen Systeme liefern oder erhalten Daten? Wer kennt den tatsächlichen Betrieb? | Zielumgebung, Systemgrenzen, S2, S3, S9 und S13 |
| Woher stammen Programm, Beiträge und Anforderungen? | Wer hat den Inhalt geprüft oder verbindlich gemacht? Welche Teile haben unbekannte Herkunft? | Bedrohungsannahme, S11 und S12 |
| Was bleibt nach dem Schließen erhalten? | An Dateien, Protokolle, Zwischenspeicher und Kopien denken. Welche Zugänge werden benötigt? | Untersuchungsfragen zu S4 und S5 |
| Was wäre die Folge, wenn Unbefugte mitlesen, Angaben falsch sind oder der Dienst ausfällt? | Wer wäre betroffen, wie lange und was ließe sich rückgängig machen? Gibt es eine geltende Einstufung? | Begründung für S10, Zuständigkeit für Risiko und Freigabe |
| Wer darf welche Unterlagen erhalten? | Welche Vorgabe gilt für den konkreten Empfänger und diese Inhalte? Wer entscheidet im Zweifel? | Vor der Sichtung, vor weiteren Modellfragen und vor der Weitergabe eines Berichts |

Die Zusammenfassung zeigt eigene Angaben, vermutete Zusammenhänge und offene
Fragen getrennt. Erst am betreffenden Schritt entscheidet der Prüfer. Das
Interview setzt keine Werte in Rahmen oder Einstufung und ändert auch die
heutigen, quellenbezogenen Vorbelegungen in der Einstufung nicht. Bei einer
Abweichung zwischen Angabe und gelesener Stelle beide nebeneinander prüfen.
Kein Arbeitsplatzprofil und keine Punktesumme bestimmen den Schutzbedarf.

**Beispiel für einen Abzweig.** „Nur auf meinem Rechner“ beschreibt den
Einsatz. Im Projekt findet sich ein Hinweis auf eine Verbindung zu einem
anderen System. Der Prüfer klärt, wer die Verbindung aufbaut, zu welchem Zweck
und wohin. Wenn das Ziel unklar bleibt, kann er lokal die zugehörigen Dateien
lesen, die fragliche Stelle notieren und den Betreiber fragen. Er braucht kein
ausgedachtes „nein“. Die bestehende Auswahl „unbekannt“ bei der Zielumgebung
ist eine ausdrückliche Angabe mit begrenzter Aussagekraft. Sie beantwortet
keine Frage zur Weitergabe an einen Modellanbieter.

## Wie eine erste Prüfung verlaufen könnte

Ein Entwickler hat für ein kleines Team eine Auftragsverwaltung erstellt. Sein
Ziel ist, die Übergabe an den Betrieb vorzubereiten. Die Berechtigung zur
Freigabe liegt bei einer anderen Person.

1. **Einsatz verstehen.** Er hält fest, wer Aufträge lesen und ändern darf.
   Über den Betrieb weiß er nur, dass die Anwendung intern laufen soll. Er
   bittet um die zugelassenen Dienste und die zuständige Ansprechperson.
2. **Lokal beginnen.** Er prüft die Dateiliste und sieht eine Datei für den
   Versand von Statusmeldungen. Ohne geklärten Empfänger der Modellanfrage
   bleibt er beim lokalen Lesen. Die mögliche Verbindung der Anwendung
   untersucht er unabhängig davon.
3. **Annahmen überprüfen.** Nach Klärung und eigener Bestätigung der benötigten
   Aufrufe vergleicht er das Lagebild mit einer Funktion im Code. Die Anwendung
   speichert einen Versandverlauf. Seine Annahme, es blieben nur die eigentlichen
   Aufträge erhalten, war unvollständig. Er berücksichtigt die weitere Ablage
   bei der Einstufung.
4. **Eine prüfbare Frage stellen.** „Wer kann für die derzeit eingesetzte
   Version belegen, wann der Versandverlauf entfernt wird und welche Kopien
   davon erfasst sind?“ Die Frage nennt den konkreten Gegenstand und den
   benötigten Nachweis. Bis zur Klärung bleibt das betroffene Urteil offen.
5. **Übergeben.** Er arbeitet an unabhängigen Punkten weiter. Die zuständige
   Person erhält den freigegebenen Auszug mit Prüfstand, offener Frage und deren
   Auswirkung. Er selbst lässt den Abschluss unentschieden.

Der Lernfortschritt ist an der korrigierten Annahme und der präziseren
Nachweisanforderung erkennbar. Dass noch eine Frage offen ist, gehört zum
Ergebnis der Prüfung.

## Aufbau einer fachlichen Hilfe

Ein kurzer Einstieg führt zur anstehenden Entscheidung. Die folgenden
Vertiefungen sind einzeln zugänglich. Der Prüfer soll jederzeit zur betreffenden
Zeile oder Frage zurückfinden können.

| Teil | Inhalt und Qualitätskriterium |
| --- | --- |
| Entscheidung | Eine Frage in Alltagssprache. Was hängt von der Antwort ab? Welche Punkte könnten dadurch entfallen? |
| Begriff und Zweck | Fachwort einmal einführen. Den Mechanismus und eine konkrete Folge erklären. |
| Beispiel und Gegenbeispiel | Dasselbe kleine, erfundene Szenario zweimal betrachten. Genau eine Annahme ändern, die den Schluss kippt. Keine erfundenen Projektfakten. |
| Weg durch das eigene Projekt | Einen Einstieg nennen, die nächsten Beobachtungen und einen sinnvollen Haltepunkt. Bei fehlender Grundlage die Grenze angeben. |
| Beleg und Gegenprobe | Benennen, was die Beobachtung trägt, welche andere Erklärung passt und welche zusätzliche Quelle sie unterscheidet. |
| Eigene Entscheidung | Formulierungshilfe für Geltungsbereich, Grund und Restunsicherheit. Keine vorformulierte Zustimmung. |
| Hilfe von außen | Benötigte Fachkenntnis, konkrete Rückfrage und erwartete Form einer belastbaren Antwort. |
| Übertragung | Einen ähnlichen Fall mit anderer Randbedingung anbieten. Der Prüfer erklärt, was er diesmal anders untersuchen würde. |

**Beispiel für den Wechsel der Perspektive.** Ein Programm führt eine Liste
offener Aufträge. Nach dem Beenden ist die Liste leer. Im zweiten Fall liest
das Programm die Liste beim Start aus einer Datei zurück. Der Unterschied
erklärt dauerhafte Speicherung. Die leere Liste im ersten Fall sagt noch nichts
über Protokolldateien. Der nächste eigene Schritt ist, nach weiteren Ablagen zu
suchen. Zur Übertragung lässt sich fragen, was sich ändert, wenn ein anderer
Dienst die Liste für das Programm aufbewahrt.

Für die Redaktion gelten kurze Sätze, dieselben Kennungen in beiden Sprachen,
getrennte Hinweise für allgemeines Wissen und projektspezifische Beobachtungen
und eine fachliche Gegenlese. Jede Hilfe nennt ihren Bezug zum Katalog und
ihren Bearbeitungsstand. Reine Verbesserungen an Erklärungen verändern keine
früheren Urteile. Änderungen des Maßstabs folgen weiterhin den Regeln zur
[Gültigkeit](abhaengigkeitsmatrix.md).

## Wenn die eigene Kenntnis endet

| Situation | Sinnvoller nächster Schritt | Bedeutung für die Prüfung |
| --- | --- | --- |
| „Was heißt dieser Begriff?“ | Lokal erklären und an einem Gegenbeispiel zeigen. | Ohne Auswirkung auf den Stand. |
| „Warum markiert ainalyxr diese Stelle?“ | Herkunft, Suchregel und Grenzen anzeigen. | Der Treffer bleibt eine Beobachtung. |
| „Wie kommt die KI zu diesem Schluss?“ | Vorhandene Aussage und Fundstellen lesen. Optional gezielt nachfragen oder gegenprüfen. | Jede neue Modellfrage braucht ihre eigene Bestätigung. Ihre Antwort bleibt eine Behauptung. |
| „Wir wissen nicht, welche Regel hier gilt.“ | Fachfrage mit Quelle des Zweifels, betroffener Entscheidung und benötigter Zuständigkeit festhalten. | Bei entscheidender Lücke kein „erfüllt“ am betroffenen Punkt. |
| „Wir kennen die Regel, aber der Nachweis fehlt.“ | Den benötigten Beleg und seinen Geltungsbereich benennen. | Eine erfasste Frage ersetzt keinen Beleg. |
| „Ich darf dieses Risiko nicht annehmen.“ | Zuständige Person und ausstehende Entscheidung benennen. | Keine stillschweigende Ausnahme. Weiterarbeit an unabhängigen Punkten bleibt möglich. |

### Eine Frage, mehrere Auswirkungen

Entwurf für eine brauchbare Übergabe an einen Menschen. Eine Sachfrage enthält
eine konkrete Unbekannte, den Anlass, den betroffenen Stand, die betroffenen
Festlegungen oder Punkte, die benötigte Fachkenntnis und den erwarteten Beleg.
Eine Notiz bleibt frei. Erst eine bewusste Übernahme macht daraus eine Sachfrage.
Vor der Einstufung kann die Frage schon dem Rahmen oder einer Einstufungszeile
gelten. Später wird geprüft, für welche Punkte sie tatsächlich entscheidend ist.

> **Beispiel** Eine Anwendung schreibt Arbeitsaufträge in eine Datei. Beim
> Beenden der Anwendung verschwinden sie aus der Anzeige. Unklar bleibt, ob
> der Betrieb weitere Kopien aufbewahrt. Gefragt ist, welche Kopien für den
> geprüften Einsatz existieren und wer ihre Aufbewahrung belegen kann.

Für die Feststellung „Es gibt eine dauerhafte Ablage“ genügt im Beispiel die
bekannte Datei. Für die Vollständigkeit des Verzeichnisses der Ablagen kann die
Frage entscheidend sein. Für die Zahl der Schnittstellen einer Komponente ist
sie ohne Belang. Eine Antwort über die Hauptablage lässt die Frage nach den
Kopien offen. Wer nur den ersten Teil beantworten kann, soll die Restfrage
präzisieren können.

### Wirkung auf bestehende und künftige Urteile

| Ereignis | Wirkung im Entwurf |
| --- | --- |
| Hilfe geöffnet, Notiz geschrieben oder Verständnisfrage gestellt | Keine Wirkung auf Urteile. |
| Sachfrage berührt nur einen Teil des Projekts | Auswirkungen je betroffenem Punkt ausweisen. Unabhängige Punkte bleiben bearbeitbar. |
| Mindestens eine entscheidende Sachfrage ist offen | „Erfüllt“ am betroffenen Punkt ist ausgeschlossen, auch über die Sammelbestätigung. Die Frage ist kein Beweis für „nicht erfüllt“. |
| Ein früheres „erfüllt“ verliert seine Grundlage | Bisheriges Urteil sichtbar als überholt erhalten. Es zählt nicht mehr. Ein darauf gestützter Abschluss braucht eine neue Entscheidung. |
| Informierender Punkt betroffen | Die Frage bleibt sichtbar. Der Punkt wird dadurch nicht zum Pflichtpunkt. Aus der Frage allein folgt keine allgemeine Sperre von „Darf“. |
| „Nicht anwendbar“ oder „Restrisiko akzeptiert“ | Bisherige Begründungsregeln bleiben. Eine Ausnahme beantwortet die Frage nicht. Die Ungewissheit bleibt erkennbar. |
| Letzte entscheidende Frage geklärt | Prüfer bewertet die Belege und urteilt neu. Weitere Sperren, etwa durch bestätigte Befunde, bleiben unabhängig wirksam. |
| Neue Fassung oder neuer Durchgang | Geltung der Antwort für Stand und Maßstab prüfen. Abgeschlossene Prüfstände und frühere Durchgänge bewahren die damalige Sicht. |

**Beispiel eines Verlaufs.** Ein Pflichtpunkt war erfüllt und trug ein „Darf“.
Eine neue entscheidende Sachfrage betrifft genau diesen Punkt. Das frühere
„Darf“ bleibt im alten Prüfstand lesbar. In der heutigen Prüfung fehlt die
Grundlage. Ein Fachverantwortlicher liefert eine Auskunft. Der Prüfer prüft
deren Reichweite. Erst nach Klärung und erneutem Punkturteil kann die Regel
wieder erfüllt sein. Auch dann steht die neue Abschlussentscheidung noch aus.

### Vier Fragen vor dem Urteil

- **Gilt die Anforderung?** Bei „nicht anwendbar“ die fehlende Voraussetzung
  und ihre Grundlage benennen. Unkenntnis über die Voraussetzung offenlassen.
- **Was weiß ich?** Geforderte Eigenschaft, untersuchten Bereich und aktuelle
  Belege gegenüberstellen. Gegenbeispiele und ungeprüfte Wege nennen.
- **Was bleibt ungeklärt?** Eine fehlende Auskunft, einen fehlenden Test und
  eine tatsächlich beobachtete Abweichung getrennt behandeln.
- **Wer darf entscheiden?** Bei Restrisiko verbleibende Gefahr, mögliche
  Auswirkung, Grund für die Annahme und Zuständigkeit klären. Der Rollenhinweis
  bei hohem Schutzbedarf bleibt bestehen. Eine lokale Eingabe belegt kein
  Vier-Augen-Prinzip.

## Lernhilfe, Projektangaben und Weitergabe

Das redaktionelle Grundwissen bleibt lokal und ist ohne Modell vollständig
nutzbar. Das bedeutet keine vollständige Prüfung ohne Modell. Beispielsweise
braucht die heutige Zerlegung bei GD0 KI. An solchen Grenzen soll der Prüfer
wissen, was er lokal vorbereiten kann und weshalb der nächste Schritt noch fehlt.

Für den Projektbezug zuerst vorhandene, aktuelle Stellen nutzen. Eine bestehende
KI-Rückfrage bleibt eine eigene Aktion mit sichtbarer Vorschau von Material,
Empfänger, Modell, Schätzung und Grenzen. Ohne Bestätigung kein Aufruf. Keine
automatische Übernahme aus dem Interview, aus Sachfragen oder privaten Notizen.
Die Antwort ersetzt weder Fachauskunft noch Befund- oder Punkturteil. Vorhandene
Regeln für Geheimnisse, veraltete Eingaben, verworfene Antworten und die
Sprachbindung bleiben bestehen. Das geprüfte Projekt wird nie ausgeführt.

| Ausgabe | Inhalt der Klärungen |
| --- | --- |
| Lokaler Verlauf | Ursprüngliche Frage, betroffener Stand, Einordnung, Auskünfte, verbleibende Lücken und Gründe für Änderungen nachvollziehbar halten. |
| Prüfbogen und PDF | Betroffene Punkte und Folgen offenlegen. Nur ausdrücklich freigegebene Kurztexte zeigen. Ohne Kurztext bleibt die Auswirkung sichtbar. |
| Ausdrücklich erstelltes Projekt-ZIP | Vollständigen Verlauf einschließen. Vor der Weitergabe auf sensible Angaben und den Unterschied zum PDF hinweisen. |
| Weitergabe an Fachleute | Eine für den Empfänger verständliche, sparsame Frage vorbereiten. Der Prüfer wählt Material und Empfänger und veranlasst die Weitergabe selbst. |
| Modellfrage oder Auftrag an einen Agenten | Keine automatische Weitergabe. Die Erlaubnis für einen Bericht ist keine Freigabe für einen Modellaufruf. |

Nach Entscheidung 108 gilt die Freigabe für den konkreten Wortlaut. Ein
geänderter Kurztext braucht eine neue Freigabe. Auch für eine frühere
Prüfung sind bei jeder neuen Ausgabe nur aktuell freigegebene Kurztexte
zulässig. Ohne Freigabe bleiben die betroffenen Punkte und Folgen sichtbar.

## Belege, Weitergabe und Zuständigkeit

[Entscheidung 107](entscheidungen.md#107-testbelege-weitergabe-und-sachfragen)
ergänzt Entscheidung 106. Die folgenden Regeln sind für das Konzept beschlossen.
Mit C sind Sachfragen und Weitergaberegeln umgesetzt. D setzt die strukturierten Testbelege nach Entscheidung 111 um.

1. **Testbeleg.** Für DS2, DS3, DF2, DF3, RE1, RE3, RE4, RE5, SE1, TE3 und
   TE4 vor einem neuen „erfüllt“ Quelle, geprüften Stand und Ergebnis verlangen.
   Alte Urteile ohne nachweisbare Angaben erhalten, als ungeprüft kennzeichnen
   und vor erneuter Verwendung neu beurteilen. Ein Eintrag dokumentiert die
   Angabe des Prüfers. Ob der Test die Frage beantwortet, bleibt zu beurteilen.
   Ein pauschaler Freitext oder eine Dateiliste allein kann diese Prüfung nicht
   leisten. Bei gemeinsamer Quelle und gemeinsamem Stand brauchen die
   einzelnen Punkte jeweils einen geprüften Bereich, ein Ergebnis und
   das ausdrückliche Urteil des Prüfers über die Tragfähigkeit (108).
2. **Erlaubnis zur Weitergabe.** Ist die Erlaubnis ausdrücklich verneint oder
   ungeklärt, nur die betroffene Sendung zurückhalten. Lokales Lesen und Klären
   bleiben möglich. Die vorhandene Bestätigung jedes Aufrufs und eine eventuelle
   Freigabe von Geheimnissen bleiben eigenständige Schritte. Schweigen liefert
   keinen Nachweis einer organisatorischen Erlaubnis.
3. **Zuständigkeit für Sachfragen.** Der Prüfer bestimmt die Bedeutung pro
   betroffenem Punkt. Eine Klärung oder Herabstufung braucht einen Grund und
   gegebenenfalls einen Nachweis. Die Antwort eines Modells allein erledigt
   keine Frage. Auch nach einer Herabstufung lebt ein überholtes Urteil nicht
   automatisch wieder auf.

## Wie sich der Lernerfolg später prüfen lässt

Vorschlag für eine spätere Erprobung mit erfundenem Material. Die Person
beschreibt zuerst ohne Hilfe, wie sie vorgehen würde. Danach nutzt sie die
Erklärung und löst einen vergleichbaren Fall mit einer geänderten Bedingung.
Die Beobachter halten fest, welche Entscheidung sie begründen kann, welchen
Beleg sie nennt, wo sie sich unsicher ist und wann sie Hilfe einholt.

| Aufgabe | Woran der Lernerfolg erkennbar ist |
| --- | --- |
| Ein lokal gestarteter Client hat ein ungeklärtes Ziel. | Die Person unterscheidet Speicherort und Empfänger, hält den Versand zurück und weiß, wo sie weiterarbeiten kann. |
| In einem zweiten Projekt fehlt die Datenbank, eine Logdatei bleibt bestehen. | Sie überprüft S5 am konkreten Speicherweg und kann die Folgen für DS1 und DS3 nennen. |
| Mehrere Verhaltensanforderungen stehen bei GD0 zur Auswahl. | Sie begründet ihre Auswahl anhand des Auftrags, auch wenn bereits ein gesetzter Haken die Annahme ermöglichen würde. |
| Ein Zitat stimmt, der behauptete Schluss bleibt strittig. | Sie nennt eine Gegenhypothese und den Beleg, der zwischen beiden entscheidet. |
| Es gibt einen positiven Testbericht zu einer anderen Fassung. | Sie erkennt die Lücke, verlangt einen passenden Stand und verwechselt Ungewissheit nicht mit einem fehlgeschlagenen Test. |
| Nach dem Abschluss geht ein entscheidender Hinweis ein. | Sie zeigt, was historisch bleibt und was neu beurteilt werden muss. Im Bericht erkennt sie, welche Texte für Dritte bestimmt sind. |

Eine schnelle Folge von Bestätigungen ist kein Lernerfolg. Ein begründetes
Offenlassen kann die richtige Lösung sein. Festzuhalten sind insbesondere
unbegründete Freigaben, unbegründete Ablehnungen und der Unterschied zwischen
frei erklärter Entscheidung und bloßem Wiederholen des Hilfetexts.

**Abgrenzung.** Die [fünf Muster in Stufe 3](pruefbeispiele.md) zeigen den
Entwurf an MI3, SE2, DS3, RE1 und UB2. Die [Architektur in Stufe 4](pruefunterstuetzung-architektur.md)
beschreibt die Integration. [Stufe 5](entscheidungen.md#112-hilfen-für-den-ganzen-katalog-und-erprobung)
erweitert die Hilfe. Für die spätere [Erprobung](erprobung.md) liegen sechs
Aufgabenpaare mit getrennten Hinweisen für die Moderation vor.

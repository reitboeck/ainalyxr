# Entscheidungsprotokoll

[English](../../en/engineering/decisions.md) | [Deutsch](entscheidungen.md)

Dies ist das verdichtete Protokoll der Produktentscheidungen hinter ainalyxr. Code-Kommentare zitieren
seine Einträge als „Entscheidung N“. Die Nummerierung folgt dem ursprünglichen deutschen Protokoll,
das der Maintainer führt. Einträge werden nie umnummeriert oder zusammengelegt.

So liest du einen Eintrag:

- **Entscheidung** sagt, was der Maintainer entschieden hat, als Regeln geschrieben. Entscheidungen
  trifft der Maintainer.
- **Verhalten** beschreibt, was gebaut wurde, und die Regeln, denen der Code folgt. Wo der Maintainer
  eine Einzelheit nicht entschieden hat, steht sie trotzdem hier, wenn der Code sich auf sie stützt.
- **Ausgelegt** nennt, was der Umsetzer (ein KI-Coding-Agent) innerhalb einer Entscheidung
  gewählt hat. Sie gelten so, wie sie umgesetzt sind, aber der Maintainer hat sie nicht
  entschieden, und sie können neu aufgegriffen werden.
- **Ersetzt/geändert durch** nennt spätere Einträge, die den Eintrag geändert haben. Eine spätere
  Entscheidung kann eine frühere ersetzen; der frühere Eintrag sagt das dann hier und behält seinen
  ursprünglichen Inhalt.

Begriffe, die durchgehend vorkommen: Das *Lagebild* (L1 bis L8) ist das Bild eines Projekts von außen
nach innen; die *Sichtung* plant, wie ein Projekt in *Teile* geschnitten wird, die jeweils in einen
Modellaufruf passen; der *Umfang* ist die Menge der Dateien, die ainalyxr liest und senden darf; die
*Vorgabe* sind die eigenen Steuerdateien des Projekts (zum Beispiel `AGENTS.md`, `SPEC.md`); die
*Einstufung* (S1 bis S13) legt fest, welche *Prüfpunkte* gelten und welche Pflicht sind; die
*Freigaberegel* sagt, wann „darf“ belegt ist; der *Rahmen* hält die Zielumgebung und die
Bedrohungsannahme. Die Kennungen der Prüfpunkte sind die englisch gebildeten Kennungen aus Entscheidung 44; ältere
Einträge sind so umgeschrieben, dass sie diese verwenden.

Wo ein Eintrag etwas als **Vorschlag** kennzeichnet, ist es nicht entschieden, auch wenn es gebaut und
in der App sichtbar ist.

## 1. Was ainalyxr ist
2026-11-21

**Entscheidung**

- ainalyxr ist eine eigene Prüfanwendung. Ihr Zweck ist zu entscheiden, ob das Ergebnis einer KI den
  Qualitätsmaßstab erfüllt, bis hin zur Frage, ob der Code in eine kritische Umgebung darf.
- Sie ist keine Entwickler-IDE und keine Erweiterung einer IDE. Sie ersetzt ein früheres Konzept eines
  Plugins für IntelliJ IDEA und PyCharm; alle früheren Überlegungen sind ersetzt.
- Sie muss auch Sprachen und Konstrukte prüfen, für die JetBrains keine Unterstützung bietet, bis hin
  zu einem 6502-Assemblerprogramm aus den 1980er-Jahren.

## 2. Die sechs Fixpunkte
2026-11-21

**Entscheidung**

1. *Kern und Hülle.* Der Kern hängt von keiner IDE ab: Katalog, Sprachzugang, Prompts, Prüfung der
   genannten Stellen, Befunde und Prüfbogen liegen im Kern. Die erste Hülle ist die eigene App von
   ainalyxr. Ein Plugin kann später eine zweite Hülle sein, deren einzige Aufgabe es ist, zu einer
   Stelle zu springen.
2. *Sprachzugang.* Drei Stufen je Sprache: Language Server, Parser, reiner Text. Je niedriger die
   Stufe, desto weniger Beleg erzeugt ainalyxr selbst und desto mehr muss von KI und Mensch kommen.
3. *Grenze der App.* Ein Betrachter mit Zeilennummern, Sprung zur Stelle, Suche und Vergleich zweier
   Stände. Kein Editor, keine Vervollständigung, kein Debugger, kein Build.
4. *Ausführung.* Die App kann eine Sandbox steuern, in der das Projekt gebaut und ausgeführt wird. Anlass
   war eine frühere Prüfung eines mittelgroßen Projekts, dessen sichtbare Mängel erst beim Ausführen
   gefunden wurden.
5. *Technik.* An dieser Stelle nicht entschieden.
6. *Früherer Spike.* Aus einem früheren technischen Spike bleiben drei Ergebnisse gültig: die Anbindung
   an ein LLM und einen lokalen Agenten, die Prüfung genannter Stellen und das Verwerfen veralteter
   Ergebnisse. Seine IDE-spezifischen Ergebnisse sind hinfällig. Die App braucht einen eigenen Spike.

**Ausgelegt**

- Punkt 4 wurde so gelesen: Die Ausführung in einer Sandbox gehört zur App. Die Bedingungen blieben hier
  offen.

**Ersetzt/geändert durch**

- Punkt 4: Bedingungen der Ausführung entschieden in 7. Punkt 5: Technik entschieden in 7.
- Punkt 3 zum Vergleich zweier Stände in 94 präzisiert und umgesetzt.

## 3. Frühere Entscheidungen, die weiter gelten
2026-11-21

**Entscheidung** (übernommen aus früheren Runden, soweit sie zur neuen Produktform passen)

- *Ausgangslage.* Es gibt keinen Referenzcode zum Vergleichen. Der Ursprung ist eine Anforderung, die ein
  KI-Agent umgesetzt hat, gesteuert über Dateien wie `AGENTS.md` oder `SPEC.md`.
- *Rahmen der Fragen.* Vier Leitfragen: Was tut der Code? Ist die Architektur gut? Tut er, was verlangt
  war? Hat er Lücken oder Sicherheitsprobleme?
- *Maßstab.* Zwei Quellen: die Vorgabe des Projekts und ein fester Katalog, der der üblichen Analyse
  unbekannten Codes folgt. Der Maßstab der Zielumgebung kommt später.
- *Beginn der Prüfung.* Eine Einstufung, per Checkbox bestätigt; aus ihr werden Prüfpunkte abgeleitet;
  ein einzelner Punkt lässt sich nur mit genannter Begründung abwählen. Die Vorgabe wird als Ganzes
  angenommen; einzelne Aussagen lassen sich ändern.
- *Ergebnis.* Je Prüfpunkt: das Soll, die Fakten, eine KI-Antwort mit geprüften Fundstellen. Die
  Fakten zum Nachlesen stehen vorn; am Ende steht ein Prüfbogen.
- *Urteile.* Fünf je Prüfpunkt: offen, automatisch belegt, erfüllt, nicht erfüllt, nicht anwendbar. Fünf
  je Befund: offen, stimmt, stimmt nicht, braucht einen Test, unerheblich.
- *Freigaberegel.* Die Einstufung macht einen Teil der Prüfpunkte zur Pflicht. „Darf“ ist nur belegt,
  wenn jeder Pflichtpunkt erfüllt ist oder eine benannte Rolle das Restrisiko akzeptiert hat. ainalyxr
  zeigt, ob die Regel erfüllt ist; es entscheidet nicht.
- *Rollen.* Gestaffelt nach Einstufung. Bei normalem Schutzbedarf prüft und entscheidet eine Person. Bei
  hohem Bedarf sind die Rollen getrennt, mit vier Augen auf Pflichtpunkten.
- *Aufwand.* Unauffällige Punkte werden je Gruppe gesammelt bestätigt. Abweichungen, offene Punkte und
  Pflichtpunkte werden einzeln beurteilt.
- *KI.* Zwei Anbindungen: ein LLM über Host und Token und ein lokaler Agent. Ein Modell wird nur auf
  Klick des Nutzers gefragt, gegebenenfalls für eine ganze Gruppe auf einmal. Eine Antwort ist eine
  Behauptung.
- *Trennung.* Fakten, KI-Aussagen und menschliche Urteile bleiben sichtbar getrennt.

**Ersetzt/geändert durch**

- Ein sechstes Urteil je Prüfpunkt, „Restrisiko akzeptiert“: 7.
- Ein Schritt des Erkundens vor der Einstufung: 8.
- Rollen und vier Augen sind nicht gebaut (36); der Prüfbogen sagt nur, dass eine Rolle nicht belegt
  ist.
- Punkte werden in Runden über die Gruppen hinweg gefragt, nicht je Gruppe: 84.

## 4. Was die Entscheidung geändert hat
2026-11-21

**Entscheidung**

- IDE-Erweiterung → eigene App.
- Fakten aus der IDE → Fakten über die drei Stufen des Sprachzugangs.
- „ainalyxr führt keinen Projektcode aus“ → die App kann eine Sandbox steuern.
- Tests, im Test-Runner der IDE gestartet → wer Tests startet und wo, ist zu klären.
- Token im Passwortspeicher der IDE → Ablage zu klären. Unverändert: Ein Token steht nie in einer
  Projektdatei, einem Prompt, einer Antwort oder einem Log.
- Die Ansichten sind für die App neu zu entwerfen. Der Arbeitsablauf aus neun Schritten bleibt.

**Ausgelegt**

- Dass drei Punkte „zu klären“ sind, war ein Schluss des Umsetzers, keine Entscheidung.

**Ersetzt/geändert durch**

- Tests und Sandbox: 7. Zehn Schritte statt neun: 8. Die Ablage des Tokens (Schlüsselbund) bleibt
  unentschieden und ungebaut.

## 5. Offene Fragen
2026-11-27 (Stand der Liste an diesem Datum)

**Entscheidung** (keine; die Liste hält fest, was offen war)

- Geklärt durch 7: Technik, Mindestmaß der Sandbox, Betrieb, Start der Tests, die Frage nach dem
  Geschwisterprojekt.
- Noch offen:
  - Wie groß eine Einheit sein darf, die an ein Modell geht, und wie Einheiten geschnitten werden. Was
    gefunden wird, hängt davon ab. Eine Messung an einem Referenzprojekt wurde begonnen und vom
    Maintainer abgebrochen; sie ist nicht ausgewertet.
  - Wer den Test für eine Entscheidungsfrage schreibt (der Weg selbst ist in 7 entschieden).
  - Welche Language Server und Parser es je Sprache gibt. Nicht untersucht.
  - Wie plattformgebundene Behauptungen geprüft werden, wie der Umfang Dateien aufteilt und ob die
    Sandbox Fremdsoftware starten darf, die in einem geprüften Projekt liegt.
  - Wie das Lesen in der Tiefe zu einem Urteil führt, also wie Dateiansicht und Kommentare mit
    Prüfpunkten, Befunden und Urteilen zusammenhängen.
  - Wie das Lagebild gebaut wird, wenn ein Projekt nicht mehr in einen Aufruf passt. Einen Weg gibt es
    seit 11.

**Ersetzt/geändert durch**

- Das Lagebild eines großen Projekts: 11 und 62.
- Größe einer Einheit durch 60 und 62 geklärt; das Lesen in der Tiefe führt über einen aus einem Kommentar
  übernommenen Befund zum Urteil: 72.
- Testautor und fremde Software in einer Sandbox nicht mehr offen: 73.

## 6. Belege
2026-11-21

**Entscheidung** (keine)

- Die Entscheidungen ruhen auf Messungen und Probeläufen an Referenzprojekten: was ein Leseansatz an
  einem mittelgroßen Projekt findet und was er übersieht; dass Zusammenführen, Widerlegen und Ranking
  von Behauptungen die Leselast kaum verringern, während Entscheidungsfragen mit Ja/Nein brauchbar sind;
  wie ein Prüfbogen an einem kleinen Projekt aussieht; was ein mehrsprachiges Projekt mit
  Fremdmaterial verlangt. Diese Belegdokumente sind intern und nicht Teil des öffentlichen Protokolls.

## 7. Nachtrag: Ausführung, Betrieb, Technik, Pflichtpunkte
2026-11-25

**Entscheidung** (aus vorgelegten Antworten in einem Interview gewählt)

- *Ausführung.* Die App führt Projektcode nur aus, wenn der Nutzer jeden einzelnen Lauf bestätigt, bei
  jeder Einstufung. Was ausgeführt wird, ist vorher sichtbar.
- *Mindestmaß der Sandbox* hängt von der Bedrohungsannahme ab: ein Container bei „nur KI-Fehler“, eine
  eigene VM bei „feindliche Quelle“.
- *Tests.* ainalyxr bietet an, Tests in seiner Sandbox zu starten; sie starten nur auf Klick des
  Nutzers; ainalyxr übernimmt das Ergebnis.
- *Restrisiko.* Ein sechstes Urteil je Prüfpunkt, „Restrisiko akzeptiert“. Es ersetzt das Urteil. Der
  Prüfbogen zeigt dazu den vorigen Stand, zum Beispiel „Restrisiko akzeptiert (vorher: nicht
  erfüllt)“, zusammen mit Rolle, Begründung und Datum.
- *Leselast.* Jede Behauptung bekommt eine Entscheidungsfrage, die sich gegen den Code mit Ja oder Nein
  beantworten lässt. Ein Test dazu läuft in der Sandbox, nur nach Bestätigung des Nutzers. Sein Ausgang
  ist ein Beleg, kein Urteil.
- *Betrieb.* Zuerst ein lokaler Dienst für eine Person, passend zu normalem Schutzbedarf. Der Kern ist
  so geschnitten, dass später ein Team-Server mit Anmeldung möglich ist. Der erste Nutzer ist der
  Maintainer, bei normalem Schutzbedarf.
- *Technik.* Durchgehend TypeScript, für Kern und UI. Zuerst ein lokaler Dienst mit Browser-UI.
  Einzelheiten, die der Technikvorschlag einem Spike zugewiesen hat, sind nicht entschieden
  (VM-Technik, Bibliothek für den Schlüsselbund, Einzelheiten des Ablageformats).
- *Geschwisterprojekt.* ainalyxr lernt von einem Geschwisterprojekt, das als Technikreferenz dient,
  und baut nicht darauf auf.
- *Gleiche Basis, gleiche Versionen* wie dieses Geschwisterprojekt: Node.js, pnpm, TypeScript, vitest,
  esbuild, Angular, Monaco als schreibgeschützter Betrachter, später Electron als Desktop-Hülle. Zuerst
  Browser, Electron später. Grund: Diese Versionen sind für den Einsatz in verwalteten Umgebungen
  freigegeben.
- *Pflichtpunkte.* Die für Pflichtpunkte vorgeschlagenen Regeln werden wie vorgeschlagen übernommen: das
  Maß, die Zuordnung der Katalogpunkte (bei normalem Schutzbedarf höchstens 11 Pflichtpunkte, bei hohem
  höchstens 26; bei „feindliche Quelle“ zusätzlich NA3, SE4 und SC2, wo nicht schon Pflicht), die Regel
  für Prüfpunkte, die aus der Vorgabe abgeleitet sind (mit tragenden Verhaltensaussagen, die bei GD0
  markiert werden), die Regeln für das Abwählen und die Bedingung für „unauffällig“. SC2 wurde in SC2
  und SC3 geteilt; der feste Katalog hat daher 36 Prüfpunkte.

**Ausgelegt** (Schlüsse des Umsetzers, nicht entschieden)

- Die Entscheidung zur Ausführung ist eine Regel für die App. Solange keine Sandbox der entschiedenen
  Stärke existiert, wird nichts von einem geprüften Projekt ausgeführt.
- Wie Container und VM aussehen müssen, ist offen. Plausibel: kein Netz, keine eingehängten Geheimnisse,
  nur der festgehaltene Projektstand, kein Zugriff auf die Dateien des Hosts.
- Ein Test für eine Entscheidungsfrage, den eine KI geschrieben hat, ist selbst eine Behauptung; sein
  Ausgang belegt nur, was der Test tatsächlich prüft.
- Jede Webseite im Browser kann einen lokalen Dienst erreichen. Weil der Dienst Token hält und eine
  Sandbox mit fremdem Code steuert, braucht er mindestens: Bindung nur an 127.0.0.1, einen Schlüssel je
  Sitzung und Prüfungen von Origin und Host. Ein Token bleibt im Dienst (im Schlüsselbund des
  Betriebssystems) und erreicht nie den Browser.
- Getrennte Rollen und vier Augen brauchen echte Identitäten. Ein lokaler Dienst für eine Person deckt
  hohen Schutzbedarf daher nicht ab.

**Ersetzt/geändert durch**

- Electron kam in 14 zur Basis. Sandbox, Tests in der Sandbox und der Schlüsselbund sind nicht gebaut.
- Ausführung, Sandbox, Tests in der Sandbox und die Ja/Nein-Entscheidungsfrage per Test entfallen: 73.
- Geändert durch 87 und 88: Der feste Katalog hat 41 Punkte; TE4 bis TE6 und die Gruppe DO mit DO1 und DO2 kommen dazu.

## 8. Zuerst erkunden: das Lagebild L1 bis L8
2026-11-27

**Entscheidung**

- Das Öffnen eines Projekts ist von außen nach innen geschnitten, vom Großen zum Kleinen. Acht Fragen
  bilden den festen Rahmen des Lagebilds:
  - L1 Was tut das Produkt?
  - L2 Welche Funktionen hat es?
  - L3 Woraus besteht es?
  - L4 Wie ist es aufgebaut?
  - L5 Welche Komponenten gibt es?
  - L6 Was tut jede einzelne Komponente?
  - L7 Wie kommunizieren die Komponenten miteinander?
  - L8 Womit kommunizieren sie nach außen? „Außen“ umfasst jede Wirkung nach außen: Netz, Dateien,
    Umgebung, gestartete Programme, Anzeige.
- „Erkunden“ ist ein eigener Schritt vor der Einstufung; der Arbeitsablauf hat zehn Schritte statt neun.
- Das Lagebild trägt kein Urteil. Der Nutzer liest es und setzt dort nichts. ainalyxr markiert
  Widersprüche und Lücken zwischen Vorgabe, gelesenen Fakten und KI-Aussagen; sie werden als Befunde am
  betroffenen Prüfpunkt beurteilt.
- Das Verzeichnis der Funktionen ist Teil des Lagebilds (L2) und kein neuer Prüfpunkt. Der Katalog
  bleibt bei 36 Punkten; die Pflichtpunkte aus 7 sind nicht berührt.
- Das Lesen ohne KI läuft sofort. Bevor die erste Frage an ein Modell geht, legt der Nutzer die
  Bedrohungsannahme fest.
- Einheiten entlang der Ebenen des Lagebilds zu schneiden (Produkt, Komponente, Weg entlang einer
  Verbindung), ist eine Annahme, die an einem Referenzprojekt zu messen ist. Das Verfahren wird vor
  jedem Lauf vorgestellt und die Zustimmung des Maintainers eingeholt.

**Ausgelegt**

- Die Bedrohungsannahme ist Frage S12 der Einstufung, nach vorn zum Lagebild gezogen. Was aus ihr folgt
  (das Mindestmaß der Sandbox aus 7), ändert sich nicht.
- Vorgabedateien werden beim Erkunden gelesen, weil das Lagebild ihre Aussagen zeigt. Zum Soll werden
  sie erst, wenn der Nutzer sie annimmt.
- Die Zustimmung zu einer Messung ist keine Zustimmung, den Quelltext eines Projekts an ein Modell zu
  senden; jeder Lauf braucht seine eigene. Fremdmaterial in einem Projekt gehört nicht zu den Einheiten,
  und nichts von einem geprüften Projekt wird ausgeführt.

**Nicht entschieden** (Vorschläge): die Felder eines Eintrags im Lagebild, wer was zu jeder Frage
liefert, die Zuordnung der Fragen zu Prüfpunkten und Einstufung, der Platz des Lagebilds im Prüfbogen,
die Reihenfolge der Gruppen in der Anzeige.

**Ersetzt/geändert durch**

- Die Messung zum Schnitt der Einheiten wurde abgebrochen (5). Die Bedrohungsannahme ist in den Schritt
  Rahmen gewandert (28).

## 9. Die Verfahrenskette
2026-11-27

**Entscheidung**

- Die Prüfung wird von einer KI unterstützt.
- Der Weg ist standardisiert: Auf jeder Stufe stehen Fragen und Antwortform fest. Das hält die Qualität
  der Beurteilung hoch.
- Zwei Tiefen: ainalyxr setzt die übergreifenden Punkte, die für jedes Projekt gleich sind. Für die
  Analyse in der Tiefe fragt es zuerst den Nutzer um Erlaubnis.
- Anzeige: Befunde werden so gezeigt, dass sich der Code mit ihnen untersuchen lässt. Was über eine
  Datei bekannt ist, steht bei der Datei. Beim Durchgehen des Codes stehen Erklärungen zwischen den
  Zeilen, so ausführlich wie ein Code-Kommentar.
- Der Aufwand wächst mit der Größe des Projekts. Er steht in Token und Aufrufen, nie in Geld: Aufrufe
  laufen über den Client, der auf dem Rechner verfügbar ist, und nutzen dessen Budget, nicht eine API,
  die je Aufruf abgerechnet wird.

**Verhalten** (die Kette)

1. *Ohne KI lesen.* ainalyxr zieht Fakten aus dem Code: Dateien nach Art, Beziehungen, Einstiegspunkte,
   Stellen mit Wirkung nach außen. Niemand fragt ein Modell.
2. *Lagebild.* Die acht Fragen aus 8 über das ganze Projekt, von ainalyxr in fester Form gestellt, auf
   Klick des Nutzers.
3. *Tiefe nach Erlaubnis.* Je Datei oder Komponente: Was bekannt ist, steht dabei; KI-Erklärungen
   stehen zwischen den Zeilen. Gefragt wird erst nach Erlaubnis des Nutzers; die Frage zeigt den
   geschätzten Verbrauch.
4. *Urteilen.* Einstufung, Prüfpunkte, Befunde, menschliche Urteile, Prüfbogen, wie in 3, 7 und 8
   entschieden.

- Die Schätzung des Verbrauchs wurde an 16 Aufrufen mit Opus 5.5 über den Client kalibriert: etwa 6.300
  Token Grundlast je Aufruf, etwa 0,4 Token je Byte Code und etwa 0,55 je Byte sonstigen Texts. Die
  Ebene des Lagebilds ist eingabelastig und wächst mit der Projektgröße; die Tiefe ist ausgabelastig und
  wächst mit der Zahl der tatsächlich geöffneten Dateien. Die Ausgabegrenze eines Modells begrenzt, wie
  groß eine Datei sein kann, die in einem Aufruf kommentiert wird.

**Ausgelegt**

- Erklärungen werden im Betrachter zwischen den Zeilen gezeigt und nie in die Dateien geschrieben. Der
  Code bleibt unverändert; die Zeilennummern sind die der Datei.
- „Den Client nutzen“ ist die Anbindung „lokaler Agent“ aus 3. Die zweite Anbindung, ein LLM über Host
  und Token, ist nicht zurückgenommen.
- Die Erlaubnis vor der Tiefe kommt zu bestehenden Regeln hinzu: Modelle werden nur auf Klick gefragt,
  und die Bedrohungsannahme wird vor der ersten Frage festgelegt.
- Dass Projekte über den festen Weg vergleichbar werden, ist ein Schluss; der Maintainer hat die
  Qualität der Beurteilung genannt.
- KI-Erklärungen und ihre Markierungen „hier hinsehen“ sind Behauptungen. Tragen die meisten
  Erklärungen eine solche Markierung, verliert die Markierung ihren Wert.

**Ersetzt/geändert durch**

- Wie Stufe 2 bei großen Projekten arbeitet: 11 und 62. Stufe 4 wurde in 24 und 36 gebaut. Die
  Verbindung von Stufe 3 zu Stufe 4 (wie das Lesen in der Tiefe zu einem Urteil wird) bleibt
  unentschieden.

## 10. Auftrag für eine Basis: die Integrated Reviewing Environment
2026-11-27

**Entscheidung**

- Eine Basis der App bauen, genannt IRE (Integrated Reviewing Environment), mit Gerüst und
  Abhängigkeiten. Sie muss: ein Verzeichnis zur Analyse öffnen, den Tokenverbrauch grob schätzen, die
  ersten Analysen starten, sie übersichtlich zeigen, weitere Analysen anbieten und Analysen auf weitere
  Bereiche oder Dateien ausdehnen.
- Aus Sicht des Maintainers ist die IRE eine UI plus eine Sammlung sorgfältig formulierter
  Analyse-Prompts, plus die kleinen Funktionen, die man braucht, um sich durch Code zu bewegen
  (Syntaxhervorhebung und Ähnliches).
- Aufbau:
  - `packages/core`: Umfang, Schätzung des Verbrauchs, Fakten ohne KI, die Analyse-Prompts, Prüfung der
    Antworten. Kennt weder Dateisystem noch UI.
  - `apps/service`: liest das Projekt, hält Ergebnisse an den Stand der Dateien gebunden, startet den
    lokalen Client. Lauscht nur auf 127.0.0.1.
  - `apps/ui`: Dateibaum, Umfang, Lagebild, Dateiansicht mit Erklärungen zwischen den Zeilen,
    Erlaubnisfrage mit Schätzung.
- Der Umsetzer hat drei Dinge hinzugefügt, und der Maintainer hat die Basis mit ihnen angenommen: Lesen
  ohne KI, Prüfung der Antworten auf Form und Anker und Ablage der Ergebnisse, gebunden an den Hash der
  Datei.
- Bewusst nicht in der Basis: Einstufung, Prüfpunkte, Befunde, Urteile, Prüfbogen, Sandbox, Language
  Server, Schlüsselbund, Electron.

**Ausgelegt**

- Die Regel, was standardmäßig im Umfang liegt, war ein Vorschlag des Umsetzers. Sie schloss
  Fremdcode in einem geprüften Projekt ein, solange er nicht von Hand abgewählt war.

**Ersetzt/geändert durch**

- Electron: 14. Einstufung: 24. Prüfpunkte, Urteile und Prüfbogen: 36. Standardumfang: ersetzt durch
  den Plan der Sichtung (11) und die Ordnerregel (54).

## 11. Sichtung vor dem Lagebild
2026-11-27, Nachtrag 2026-12-04

**Entscheidung**

- Ein Projekt, das nicht in einen Aufruf passt, wird über eine Sichtung mit einem Plan und
  Teil-Lagebildern angegangen, damit niemand den Umfang von Hand schneiden muss:
  - *Sichtung.* Ein Aufruf mit Struktur und ausgewählten Texten (Präzisierung in 113).
    Das Modell sieht Ordner- und Dateinamen mit Größen,
    die Vorgabe- und Build-Dateien und die Beziehungen zwischen Ordnern, die ainalyxr gelesen hat.
  - *Plan.* Die Antwort ordnet jeden Ordner ein (eigener Code, Tests, Daten, generiert, Fremdmaterial,
    Konfiguration, Dokumentation), sagt, was gesendet werden soll, nennt die Endungen der Quelldateien
    und teilt das Projekt in Teile, die jeweils in einen Aufruf passen.
  - *Umfang.* Der Plan setzt den Umfang. Der Nutzer sieht ihn und kann ihn ändern.
  - *Teil-Lagebilder.* Die acht Fragen je Teil, nach Erlaubnis, mit Schätzung.
  - *Zusammenfassung.* Ein Aufruf fügt die Teil-Lagebilder zum Lagebild des ganzen Projekts zusammen.
    Er erhält die Teil-Lagebilder mit möglichen Quelltextzitaten. Bei nur einem Teil entfällt er.
- Stufe 2 der Kette hat daher drei Schritte. Ein kleines Projekt lässt sich weiterhin in einem Aufruf
  beschreiben.

**Verhalten** (Regeln unabhängig vom Plan, der eine KI-Behauptung ist)

- Jede Datei im Umfang landet in genau einem Teil. Dateien, die der Plan vergisst, erscheinen in einem
  Teil „Übrige Dateien“, gekennzeichnet als nicht vom Plan zugeordnet.
- Ein Teil, der für einen Aufruf zu groß ist, wird nach Pfad geteilt.
- Der Plan kann keine Binärdateien und keine unbekannten Endungen in einen Prompt ziehen.
- Die Fundstellen der Zusammenfassung werden wie jede andere Antwort gegen den Code geprüft.
- Solange die Sichtung läuft, muss die UI sichtbar machen, dass der Plan noch aussteht; der alte Umfang
  ist nicht das Ergebnis.

**Nachtrag 2026-12-04: der Eintrag für die Wurzel.** Ein Plan nannte das Wurzelverzeichnis mit der
Bezeichnung, die die Ordnerliste dafür verwendet, und die App suchte nach einem Ordner dieses Namens;
zwei Skripte auf der Wurzelebene landeten unter den übrigen Dateien, was einen zusätzlichen Aufruf und
eine Zusammenfassung verursachte. Entschiedene Korrektur:

- Ein Name, eine Bedeutung: Die Bezeichnung der Wurzel (`(Wurzel)` im deutschen Prompt) steht nur für
  die Dateien direkt im Wurzelverzeichnis, nicht für die Ordner darunter. Der Prompt der Sichtung sagt
  das ausdrücklich. Ein Ordner, den kein Teil nennt, erscheint weiterhin unter den übrigen Dateien.
- Der Umfang hat eine wirksame Zeile für die Wurzel, die sich wie ein Ordner anhaken und wieder abwählen lässt.
  Vorgabedateien zählt sie nicht mit; sie werden immer gesendet.
- Bestehende Ergebnisse: Ein Teil-Lagebild, dessen Teil durch die Korrektur Dateien dazubekommt, wird
  veraltet; das Lagebild eines Teils, den es nicht mehr gibt, bleibt ungenutzt im Datenordner.
- Bekannte Grenzen: Antwortet ein Modell für die Wurzel mit „.“, landen die Dateien weiterhin unter den
  übrigen Dateien; ein Ordner, der wörtlich wie die Bezeichnung der Wurzel heißt, wird zusammen mit der
  Wurzel behandelt; Paketdateien in der Wurzel werden für die Paketliste gelesen, auch wenn die Zeile für die Wurzel nicht angehakt ist.

**Ersetzt/geändert durch**

- Analysewerkzeuge werden aus der Reichweite des Plans gehalten: 29. Ordnerregel des Umfangs: 54.
  Zusammenfassungen, die für einen Aufruf zu groß sind: 62.

## 12. Agenten, Modell und Aufwand
2026-12-03

**Entscheidung**

- Die App zeigt, welche Agenten es auf dem Rechner gibt. Modell und Aufwand sind wählbar, beginnend mit
  dem Client `claude`.

**Verhalten**

- *Erkennung.* Gesucht wird im Suchpfad und an bekannten Orten. Nur der Client, den ainalyxr nutzt,
  wird gestartet, für Version und Anmeldestand, ohne ein Modell aufzurufen. Andere Agenten werden nur
  als Dateien gesucht, weil ihr Start Updates installieren oder nach außen greifen kann.
- *Anzeige.* Gefunden, angemeldet und von ainalyxr angebunden werden getrennt gezeigt. Ein Stand, der
  sich nicht lesen lässt, ist „unbekannt“, nie „abgemeldet“.
- *Anmeldedaten.* Festgehalten: Art der Anmeldung, Anbieter, Abo. Adresse und Organisation, die der
  Client meldet, verlassen nie den Dienst.
- *Modelle.* Eine feste Liste (Fable 5.2, Opus 5.5, Sonnet 5.5, Haiku 5.5), weil kein Befehl des
  Clients zum Auflisten der Modelle bekannt ist. Ob das Konto ein Modell nutzen darf, zeigt sich erst
  beim Aufruf.
- *Aufwand.* `low` bis `max` oder die Voreinstellung des Clients; bei der Voreinstellung übergibt
  ainalyxr nichts.
- *Reichweite der Wahl.* Eine Voreinstellung je Projekt, in jeder Frage vor einem Aufruf für diesen einen
  Aufruf änderbar. Die Frage nennt Modell, Aufwand und Anmeldung.
- *Ergebnis.* Angefordertes Modell und vom Client gemeldete Modelle stehen nebeneinander. Fehlt das
  angeforderte unter den gemeldeten, sagt die App das.
- *Grenzen.* Kontext- und Ausgabegrenzen hängen vom Modell ab. Die Werte stammen aus der
  Modellreferenz des Herstellers, nicht aus Messung. Ein unbekanntes Modell zählt als klein.
- *Anbieter.* Für `claude` nicht wählbar; er folgt aus der Anmeldung. Die App zeigt ihn.
- Die Schätzung ist nur für Opus 5.5 gemessen; jede andere Wahl ist als ungemessen gekennzeichnet.

**Ausgelegt**

- Vorgeschlagene Reihenfolge (damals nicht entschieden): zuerst LM Studio, Codex, sobald klar ist, dass
  es ohne Werkzeuge laufen kann, und eine Beschränkung je Projekt auf „nur lokal“.

**Ersetzt/geändert durch**

- LM Studio und Codex angebunden: 13. „Gemessen“ eingeengt auf Opus 5.5 mit Aufwand `high`: 42.
  Eingabefaktoren für Codex: 64. Ansicht der Agenten je Anbieter: 63.

## 13. LM Studio und Codex
2026-12-03

**Entscheidung**

- Beide sind angebunden. Die Frage der Reihenfolge aus 12 ist geklärt. Eine Beschränkung je Projekt auf
  „nur lokal“ bleibt unentschieden.
- Korrektur: Die globale Anweisungsdatei des Nutzers für den Claude-Client wurde mit jedem Aufruf
  gesendet, ohne dass die Frage vor dem Aufruf sie nannte. ainalyxr startet den Client jetzt mit
  `--setting-sources ""`, sodass keine Einstellungen oder Anweisungsdateien des Nutzers gelten. Seitdem
  heißt „Voreinstellung des Clients“ die eingebaute Voreinstellung des Clients, nicht die vom Nutzer
  eingestellte.

**Verhalten** (vom Umsetzer gewählt, nach den Regeln aus 12; nicht einzeln entschieden)

- *Wahl.* Anbieter, Modell und Aufwand, als Voreinstellung je Projekt und je Aufruf. Eine gespeicherte
  Wahl ohne Anbieter (ältere Daten) zählt als Claude.
- *Modelle.* Für Codex aus seinem mitgelieferten Katalog, für LM Studio vom Server. Die Stufen des
  Aufwands tragen die eigenen Namen des Anbieters.
- *Kein Ersatz.* Ist das gewählte Modell nicht verfügbar, wird nichts gesendet. ainalyxr wechselt nie
  von sich aus zu einem anderen Modell oder Anbieter.
- *Frage vor dem Aufruf* nennt den Empfänger (Anthropic, OpenAI oder LM Studio auf diesem Rechner) und
  die Besonderheiten des Wegs.
- *Erkennung* fragt die angebundenen Agenten (Claude, Codex, LM Studio) ab, ohne ein Modell aufzurufen.
  Andere werden weiterhin nur als Dateien gesucht.
- *Adresse von LM Studio.* Nur dieser Rechner, ohne Token. Ein anderer Host wäre eine eigene
  Entscheidung.
- *Kontext von LM Studio.* Der Standardkontext von LM Studio ist zu klein. ainalyxr lädt das Modell mit
  ausreichendem Kontext und entlädt es danach. Eine Instanz, die der Nutzer mit ausreichendem Kontext
  geladen hat, wird genutzt und bleibt geladen.
- *Prüfungen bei LM Studio.* Eine Antwort wird verworfen, wenn der Kontext voll war, die gemeldete
  Nutzung fehlt, zu wenig Eingabe gelesen wurde oder ein Werkzeugaufruf vorkommt.
- *Codex-Home.* Ein eigenes Verzeichnis im Datenordner von ainalyxr, in dem sich der Nutzer über das
  Terminal anmeldet. Das eigene Codex-Home des Nutzers wird nie genutzt, und seine Anmeldung wird nie
  gelesen oder kopiert.
- *Codex-Werkzeuge.* Abgeschaltet über den Modellkatalog und die Schalter von Codex, dazu die
  schreibgeschützte Sandbox und ein leeres Arbeitsverzeichnis.
- *Codex-Probe.* Vor jedem Aufruf läuft Codex ohne Projektinhalt gegen einen lokalen Platzhalter. Bietet
  es ein Werkzeug an, das handeln kann, wird nichts gesendet.
- *Codex-Antwort.* Jedes Ereignis außer Text oder Reasoning verwirft die Antwort.
  Umgebungsvariablen, die mit `OPENAI_` oder `CODEX_` beginnen, werden nicht weitergegeben.
- Grenzen, die die App nennt: Codex nennt das antwortende Modell nicht; ein angebundenes LM Studio ist
  kein Beweis, dass das Modell lokal läuft (es kann von einem anderen Rechner bereitgestellt werden);
  LM Studio kann Anfragen selbst protokollieren.

**Ersetzt/geändert durch**

- Aufrufe an LM Studio liefen ursprünglich einzeln nacheinander; seit 56 gilt eine globale Grenze von
  zwei gleichzeitigen Aufrufen.
- Kontingent von Codex: 61. Schätzung der Eingabe für Codex: 64.

## 14. Desktop-Hülle mit Electron
2026-12-03

**Entscheidung**

- Electron (44.9.1) kommt als weitere Hülle dazu. Kern- und Dienstlogik bleiben. Der Webserver bleibt,
  für Tests und einen späteren Team-Server.
- Der erste Schritt umfasst das Fenster, den Ordnerdialog, eine verlässliche Suche nach Agenten,
  Isolation und den Start auf macOS. Nicht dazu gehören: Installer, Signatur, Schlüsselbund, Windows.
- Electron wird von der Liste der Dinge gestrichen, die nicht in der Basis sind (10); der Rest dieser
  Liste bleibt.

**Verhalten** (vom Umsetzer gewählt)

- *Dienstlogik.* Alle Dienstaufrufe liegen in einem Teil ohne den Webserver; Webserver und
  Desktop-Hülle nutzen dieselbe Logik.
- *Kein Port.* Die Desktop-Hülle öffnet keinen Port. Das Fenster spricht über einen internen Kanal mit
  dem Hauptprozess; der Hauptprozess spricht mit einem eigenen Dienstprozess.
- *Fenster.* Kein Node, kontextisoliert, in der Sandbox von Chromium. Es kennt zwei Funktionen: einen
  Aufruf an den Dienst und den Ordnerdialog.
- *Nach außen.* Seiten laden nur aus dem gebauten Verzeichnis. Fremde Adressen, Navigation, neue Fenster
  und Downloads sind gesperrt; alle Berechtigungen werden verweigert außer dem Schreiben in die
  Zwischenablage.
- *Suche nach Agenten.* Beim Start aus dem Dock fehlt der Suchpfad des Terminals. Die Hülle fragt die
  Login-Shell des Nutzers einmal danach; diese führt die Startdateien des Nutzers aus wie jedes neue
  Terminal. Temporäre Verzeichnisse von `fnm` werden zu den dauerhaften aufgelöst.
- *Beenden.* Das Schließen des Fensters beendet die App. Läuft eine Analyse, fragt die App zuerst nach. Danach
  läuft kein von ainalyxr gestartetes Programm weiter.
- *Daten.* Derselbe Datenordner wie beim Browser-Dienst.

**Ausgelegt / offen**

- Die Sicherheitsupdates von Chromium sind jetzt Pflicht von ainalyxr. Ob ainalyxr den
  Versionsupdates des Geschwisterprojekts folgt, ist offen.
- Beide Hüllen können zugleich auf denselben Daten laufen; sie sind nicht abgestimmt.

**Ersetzt/geändert durch**

- Paketierung: 15. Korrektur der Suche nach Agenten (immer im Home-Verzeichnis fragen): 15.

## 15. Paketierte App für das Dock
2026-12-03

**Entscheidung**

- ainalyxr als Anwendung für das Dock paketieren. Weiterhin nicht dazu gehören: Installer, eine
  Signatur für andere Rechner, Schlüsselbund, Windows.

**Verhalten** (vom Umsetzer gewählt, nach dem Vorbild des Geschwisterprojekts)

- `pnpm run package` baut `ainalyxr.app` für diesen Rechner (macOS, arm64). Danach braucht sie das
  Repository nicht mehr.
- Inhalt: ein Archiv mit drei gebündelten Dateien, die UI und ihre Lizenztexte. Keine Forge-Module.
- Fuses: kein Ausführen als Node, kein `NODE_OPTIONS`, kein Debugger per Schalter, Laden nur aus dem
  Archiv, Integritätsprüfung des Archivs.
- Abweichungen vom Geschwisterprojekt: Die UI liegt im integritätsgeprüften Archiv statt daneben. Die
  Verschlüsselung der Cookies ist aus: ainalyxr hat keine Cookies, und sie würde den Schlüsselbund des
  Nutzers öffnen.
- Signatur: ad hoc, ohne Namen, nur für diesen Rechner gültig.
- Abhängigkeiten: Forge 7.11.2 (`cli`, `plugin-fuses`) und Fuses 2.1.3. Forge verweist über eine
  Git-Adresse auf einen Fork von node-gyp, was pnpm sperrt; derselbe Fork wird stattdessen aus der
  Registry genommen, und die Sperre bleibt an.
- Korrektur der Suche nach Agenten: Die Login-Shell wird immer im Home-Verzeichnis gefragt. Im
  Startordner der App gefragt, wählte `fnm` die Node-Version (und damit welches `claude`) nach diesem
  Ordner.

**Ausgelegt / Grenzen**

- Bei mehreren Installationen von `claude` nimmt ainalyxr die erste gefundene; fehlt sie gerade (zum
  Beispiel während eines Selbstupdates), still die nächste.
- Die Integritätsprüfung schützt das Archiv, nicht gegen jemanden, der die ganze App ersetzen kann.

**Ersetzt/geändert durch**

- Das Entwurfssymbol wurde in 48 ersetzt. Weitere Installationen werden seit 63 gezeigt.

## 16. Verlässlichkeit der Ergebnisse
2026-12-03

**Entscheidung**

- ainalyxr darf nicht: Code still wegfallen lassen, Aussagen machen, um eine Quote zu erfüllen, Dinge
  nach Namen zusammenlegen, trotz Lücken ein Ergebnis erzeugen oder geprüftes Material auf das Werkzeug
  wirken lassen.

**Verhalten** (Regeln und Umsetzung stammen vom Umsetzer; der Maintainer hat sie nicht einzeln
entschieden)

- *Nichts fehlt ungesagt.* „Nicht gelesen“ nennt jede unlesbare Quelldatei, jede Datei außerhalb von
  Git und jede gekürzte Vorgabedatei, mit ihrem Grund. Lagebild und Dateiansicht nennen, was sie nicht
  abdecken, auch Dateien, die später in den Umfang gekommen sind.
- *Grenzen, nie Quoten.* Prompts setzen keine Mindestzahlen (kein „mindestens eine Fundstelle“, keine
  „drei Kernpunkte“, kein „Markierungen sparsam verwenden“). Was ein Höchstmaß auslässt, soll die
  Antwort nennen; die App sagt, wenn eine Liste ihre Grenze erreicht hat.
- *Gleicher Name heißt nicht gleiche Sache.* Teile bekommen eindeutige Namen; alle Aufgaben einer
  Komponente werden gezeigt, nie von einer gleichnamigen überschrieben.
- *Kein Ergebnis trotz Lücken.* Leere und abgeschnittene Antworten werden verworfen, nie ergänzt.
  Unvollständige Ergebnisse heißen unvollständig, und nichts (keine Zusammenfassung) wird auf ihnen
  gebaut.
- *Geprüftes Material wirkt nicht.* Programme, die die Git-Konfiguration eines Projekts starten könnte,
  sind abgeschaltet; wo das unmöglich ist, wird die Abfrage übersprungen. Symbolischen Links wird nicht
  gefolgt. Texte aus einem Projekt oder von einem Modell werden nie als HTML gerendert und erreichen nie
  eine Shell. Das Git eines Projekts wird nur über `apps/service/src/git.ts` gelesen.
- Dateien, die Git ignoriert, werden nicht gelesen und nicht aufgelistet; die App sagt das.
- Ergebnisse von vor der Regel bleiben; was sie auslassen, wird auch für sie gezeigt.

**Ausgelegt** (Vorschlag für die Stufe des Urteilens, später in 36 gebaut): Ein Befund hat immer eine
geprüfte Fundstelle; Befunde werden nie allein nach Titel zusammengelegt; ein Gesamturteil setzt ein
Mensch, und es ist unmöglich, solange ein Teil fehlt.

**Ersetzt/geändert durch**

- Jeder Fehlschlag wird aufgelistet: 30. Verworfene Antworten werden als Rohdateien aufbewahrt: 57.

## 17. Fortschrittsanzeige
2026-12-03

**Entscheidung**

- Eine Fortschrittsanzeige bauen, damit sich eine laufende Analyse sichtbar bewegt und bestenfalls
  zeigt, was geschieht.

**Verhalten** (vom Umsetzer gewählt)

- Ein Streifen unter der Navigation, in jeder Ansicht, eine Zeile je laufender Analyse.
- Inhalt: ein bewegter Balken, der Schritt, die verstrichene Zeit; bei Claude außerdem der Abschnitt,
  der gerade geschrieben wird, die bisher genannten Dateien und bei einem Kommentar die aktuelle Zeile.
- Keine Prozentangabe: Niemand weiß vorher, wie lang eine Antwort wird.
- Kein „lese Datei X“: Das Modell bekommt alle Dateien auf einmal. Was gezeigt wird, stammt aus der
  Antwort, die gerade geschrieben wird; genannt werden nur Dateien, die gesendet wurden, und Zeilen, die
  es gibt.
- Stille: Nach 20 Sekunden ohne Nachricht sagt der Streifen, seit wann nichts angekommen ist. Der Balken
  allein beweist nicht, dass der Agent arbeitet.
- Nur die letzte Nachricht des Clients ist die Antwort. Was unterwegs ankommt, wird angezeigt, nie
  gespeichert und nie ausgewertet.
- Claude wird mit `--output-format stream-json --verbose --include-partial-messages` aufgerufen. Codex
  und LM Studio melden unterwegs nichts; ihre Zeilen zeigen Bewegung, Schritt und Zeit.

**Ersetzt/geändert durch**

- Wartende Aufrufe in der Warteschlange: 56. Gestufte Zeilen für Zusammenfassungen: 62.

## 18. Anzeige des Kontingents
2026-12-03

**Entscheidung**

- Zeigen, wie viel Kontingent die Agenten noch haben, zuerst für Claude.

**Verhalten** (vom Umsetzer gewählt)

- *Quelle.* Der Client meldet den Stand bei jedem Aufruf mit einem Abo; ainalyxr liest ihn mit. Kein
  zusätzlicher Aufruf, kein Zugriff auf die Anmeldung.
- *Wo.* In der Kopfzeile, ausführlich im KI-Dialog und in jeder Frage vor einem Aufruf.
- *Einheit.* Wie viel Prozent des Fensters übrig sind, abgerundet. Nie in Token umgerechnet.
- *Alter.* Immer mit seiner Uhrzeit. Ist das Fenster inzwischen abgelaufen, wird kein Wert gezeigt.
- *Warnung.* Wenn der Client warnt oder abgelehnt hat, wenn die Nutzung über das Kontingent hinausgeht,
  und ab 20 Prozent Rest. Nichts wird gesperrt.
- *Unbekannt* vor dem ersten Aufruf und wenn der letzte Aufruf nichts gemeldet hat (zum Beispiel mit
  einem API-Schlüssel).
- *Ablage.* Nur der letzte Stand, je Rechner, in `quota.json` im Datenordner von ainalyxr, ohne
  Kontodaten.
- Das gemeldete Feld ist vom Hersteller nicht dokumentiert und kann sich ändern; dann sagt die Anzeige
  „unbekannt“.

**Ersetzt/geändert durch**

- Kontingent von Codex: 61. Platz in Kopfzeile/Status: 52.
- In der Statusleiste steht die Zeit des Kontingents im Titel der Zelle, nicht in der Zelle: 79.

## 19. Abbrechen
2026-12-03, Nachtrag 2026-12-04

**Entscheidung**

- Jede Aktion muss abbrechbar sein.

**Verhalten** (vom Umsetzer gewählt)

- Abbrechbar: jede laufende Analyse, einzeln oder alle zusammen, auch eine, die noch wartet; das Öffnen
  eines Projekts; die Suche nach Agenten. Fragen und der Ordnerdialog waren schon abbrechbar.
- Analysen eines zuvor geöffneten Projekts laufen weiter. Sie erscheinen mit ihrem Projekt im Streifen,
  lassen sich dort abbrechen, und ihr Ende wird gemeldet.
- Das Abbrechen einer Analyse fragt nach Bestätigung, weil ihr Ergebnis verloren geht.
- Nach dem Abbrechen wird nichts gespeichert, nicht einmal eine Antwort, die noch ankommt. Ein früheres
  Ergebnis bleibt. War die Antwort schon angenommen, ist es zu spät, und die App sagt das.
- Was verbraucht ist, bleibt verbraucht; wie viel, ist unbekannt. „Bevor etwas gesendet wurde“ heißt es
  nur, wo es sicher ist.
- Der Client-Prozess wird gebeten, sich zu beenden, und nach drei Sekunden zwangsweise beendet. Bei Codex startet
  kein weiterer Schritt.
- Bei LM Studio wird die Anfrage geschlossen. Wird gerade ein Modell geladen, wartet das Abbrechen darauf,
  damit ainalyxr es wieder entladen kann.

**Nachtrag 2026-12-04: Der Browser-Dienst beendet, was er gestartet hat.** Der Dienst behandelte keine
Signale und ließ Clients weiterlaufen, wenn er beendet wurde. Entschieden („ja, bau es“):

- Bei SIGTERM, SIGINT oder SIGHUP hält der Dienst zuerst alles an und endet dann, wie die
  Desktop-Hülle. Er nimmt keine neuen Anfragen an, sagt in einer Zeile, wie viele Aufrufe er anhält und
  dass nichts davon gespeichert wird, und endet mit demselben Signal.
- Ein zweites Signal wartet nicht mehr: Was noch läuft, wird sofort zwangsweise beendet, statt zurückzubleiben; ein
  für einen Aufruf geladenes Modell wird dann nicht entladen.
- Tests räumen ihre Kindprozesse auf, auch wenn sie fehlschlagen.
- Nicht abgedeckt: SIGKILL und Abstürze.

**Ersetzt/geändert durch**

- Wartende Aufrufe werden abgebrochen, bevor etwas gesendet wird: 56. Das Schließen eines Projekts wird
  abgelehnt, solange eine Analyse läuft: 47.

## 20. Senden trotz möglicher Geheimnisse
2026-12-04

**Entscheidung**

- Die Sperre, die einen Aufruf anhält, weil eine Zeile wie ein Geheimnis aussieht, muss sich vom Nutzer
  aufheben lassen.

**Verhalten** (vom Umsetzer gewählt)

- Anhalten bleibt die Voreinstellung. Ohne Freigabe geht nichts hinaus.
- Der Hinweis nennt jede Stelle mit der Art des Musters; jede Stelle lässt sich ansehen, während der
  Hinweis stehen bleibt.
- Freigabe: „Trotzdem senden“, dann eine Frage mit allen Stellen, dem Empfänger, dem Verbrauch und den
  Folgen. Mehrere angehaltene Aufrufe mit derselben Wahl werden zusammen gefragt.
- Reichweite: nur dieser Aufruf, diese Stellen mit diesem Inhalt und dieser Empfänger. Ändert sich
  davon etwas, hält ainalyxr wieder an. Nichts wird gemerkt; es gibt keinen Schalter, der die Suche
  abschaltet.
- Folgeaufrufe: Eine Antwort kann eine freigegebene Stelle zitieren. Deshalb werden auch Antworten der
  Teile vor der Zusammenfassung und Aussagen des Lagebilds vor einem Kommentar durchsucht.
- Das Ergebnis hält fest, dass es trotz Treffern gesendet wurde; gespeichert werden Datei, Zeile und
  Art, nie der getroffene Text.
- Nicht aufhebbar, und zuerst geprüft: fehlende Bedrohungsannahme (später: fehlender Rahmen), Modell
  nicht verfügbar, zu groß für einen Aufruf.
- Die Regel, dass keine Token in Prompts gelangen, bleibt, es sei denn, der Nutzer gibt diese Stellen
  für diesen Aufruf frei. Nur der Nutzer beurteilt, ob ein Treffer ein echtes Geheimnis ist. ainalyxr
  gibt nie selbst eine Stelle frei.
- Grenzen, die die App nennt: Die gespeicherte Antwort ist unverschlüsselt und kann eine freigegebene
  Stelle wörtlich zitieren; bekannt sind nur feste Muster je Zeile, und was auf keines passt, hält
  nichts an.

**Ersetzt/geändert durch**

- Ein Wechsel der Sprache zwischen Anhalten und Freigabe hält wieder an: 37. Gestufte
  Zusammenfassungen: 62.

## 21. Architekturmuster und Schichten
2026-12-04

**Entscheidung**

- Muster im Code sollen erkannt und gekennzeichnet werden. Schritt 1 von drei vorgeschlagenen Schritten
  ist gebaut.

**Verhalten** (vom Umsetzer gewählt)

- Teil von L4, kein eigener Aufruf: Architekturmuster mit Begründung, was die Vorgabe verlangt, und die
  Schichten mit ihren Pfaden und dem, was jede nutzen darf.
- Grenzen im Prompt: kein Muster, nur um eines zu nennen; ein Ordnername allein zeigt keines. „Darf
  nutzen“ nennt, was das Muster erlaubt, nicht, was die Importe tun.
- Vergleich ohne KI: Jeder gelesene Import zwischen zwei Schichten, den die angegebene Schichtung nicht
  erlaubt, wird im Lagebild mit Datei und Zeile aufgeführt.
- Muster und Schichten sind eine KI-Aussage, der Vergleich ist ein Fakt. Ein Treffer ist ein
  Widerspruch zwischen beiden, kein Urteil: Die Zuordnung oder der Import kann falsch sein.
- Nicht verglichen, und genannt: Dateien in keiner Schicht, Dateien, die zwei Schichten beanspruchen,
  Sprachen ohne gelesene Importe, Pfade und Namen in der Antwort, die es nicht gibt, doppelte Namen von
  Schichten.
- „Kein Widerspruch gefunden“ steht nie ohne den Hinweis, dass Importe nur für Python, Java, TypeScript
  und JavaScript gelesen werden und dass Verbindungen zur Laufzeit fehlen.
- Ältere Lagebilder bleiben gültig und sind nicht unvollständig; sie sagen, dass nichts verglichen
  wurde.
- Nachtrag (am selben Tag): Der Vergleich nennt der Reihe nach das Ergebnis (wie viele Importe über
  Schichten hinweg gelesen wurden, wie viele die Schichtung der KI erlaubt, welche Schicht welche ohne
  Erlaubnis nutzt), was es bedeutet (zwei mögliche Erklärungen, kein Urteil, die Zahl sagt nichts über
  das Gewicht), was zu tun ist und was der Vergleich nicht sieht. Auch „Kein Widerspruch“ nennt seine
  Bedeutung: Es stützt die Beschreibung der KI und beweist das Muster nicht.

**Nicht gebaut**: Zyklen zwischen Ordnern, Entwurfsmuster innerhalb von Dateien und über Dateien hinweg
(Schritte 2 und 3); die Zuordnung eines Widerspruchs zu einem Prüfpunkt (MA1, LY1, LY2).

**Ersetzt/geändert durch**

- Widersprüche zu den Schichten erscheinen im Bericht und können KI-Arbeitsanweisungen bekommen: 45.

## 22. Aufbau der UI
2026-12-04, Nachtrag 2026-12-05

**Entscheidung**

- Der Aufbau wurde selbst auf großen Bildschirmen unübersichtlich; ihn überarbeiten, orientiert an den
  JetBrains-IDEs. Zuerst wurde eine Skizze gemacht und zum Bauen angenommen.

**Verhalten** (Einzelheiten stammen vom Umsetzer)

- Die *Mitte* gehört dem Code oder dem Lagebild. Reiter: Start, Lagebild, einer je geöffneter Datei,
  jeder schließbar.
- *Werkzeugfenster.* Links: Dateien, Umfang, Struktur. Rechts: „Zur Datei“ und die Karte des Lagebilds.
  Unten: Analysen, Meldungen, Widersprüche. Je Seite ist eines offen; die Randleisten öffnen, wechseln
  und schließen sie.
- *Größen.* Ränder lassen sich ziehen; offene Fenster und Größen überstehen einen Neustart. In einem
  kleinen Fenster weichen die Werkzeugfenster, und die Mitte behält mindestens 45 %.
- Der *Arbeitsablauf* steht oben als Schrittfolge. Noch nicht gebaute Schritte erscheinen gestrichelt
  und ohne Funktion.
- Die *Startseite* enthält Sichtung, Plan und Teile.
- *Datei.* Was über eine Datei bekannt ist (kommentiert, gelesen, Widersprüche), steht rechts vom Code.
- *Widersprüche.* Ein Import gegen die Schichten des Lagebilds erscheint an vier Stellen: in der Liste
  unten, als Punkt im Dateibaum, im Fenster Struktur und als Fakt zwischen den Zeilen des Codes.
- Die *Statusleiste* zeigt Stand, Bedrohungsannahme, KI, Kontingent, Widersprüche, Meldungen und
  laufende Analysen. Agenten werden in einem Dialog gezeigt.
- *Meldungen.* Eine Meldung oder ein angehaltener Aufruf öffnet das untere Fenster von selbst, damit
  nichts ungesehen bleibt. Ein gestarteter Aufruf öffnet „Analysen“, wenn unten nichts offen ist.
- Unverändert: Fragen, Prompts, Prüfungen und Ablage. Die Frage vor jedem Aufruf bleibt ein Dialog.
  Monaco bleibt schreibgeschützt; Erklärungen stehen in der Ansicht, nie in Dateien.
- Nachtrag 2026-12-05 (Reiterleiste): Die Reiterleiste hat keine sichtbare Bildlaufleiste; das Mausrad
  bewegt sie seitwärts, und der gewählte Reiter (auch ein neu geöffneter am Ende) rollt von selbst ins
  Bild.

**Ersetzt/geändert durch**

- Schrittfolge: 23, 24, 28, 36. Pfeile an den Reitern: 50. Die Statusleiste ändert nichts mehr: 52.

## 23. Der nächste Schritt an einer Stelle
2026-12-04

**Entscheidung**

- Die Schaltflächen, die den Arbeitsablauf weiterbringen, müssen an einer Stelle und sichtbarer sein.
  Die Tiefe kommt mit Vorschlägen von Dateien.
- Nachtrag (am selben Tag): Jede Datei kommentieren zu lassen, darf keine Notwendigkeit sein. Die erste
  Fassung hatte „Tiefe“ zu einem Schritt gemacht und von Datei zu Datei geführt; das war eine Auslegung
  des Umsetzers, keine Entscheidung, und wurde auf Wort des Maintainers zurückgenommen.

**Verhalten** (Einzelheiten stammen vom Umsetzer)

- Eine Leiste „Nächster Schritt“ unter der Schrittfolge, auf jedem Reiter gleich. Sie nennt den
  Schritt, beschreibt die Lage in einem Satz und hat höchstens eine hervorgehobene Schaltfläche.
- Reihenfolge: Bedrohungsannahme festlegen, Sichtung starten, Lagebilder offener Teile erstellen, Teile
  zusammenfassen, ein veraltetes Lagebild erneuern.
- Schaltflächen, die den Arbeitsablauf weiterbringen, stehen nur in der Leiste. Was kein nächster
  Schritt ist, bleibt, wo es war: einen einzelnen Teil erstellen oder ansehen, Sichtung oder
  Zusammenfassung wiederholen.
- Während ein Aufruf des Schritts läuft, bietet die Leiste nichts zum Starten an, nur den Fortschritt.
- Einzelne Dateien sind ein Angebot, kein Schritt. Liegt eine Datei vorn, die sich kommentieren lässt,
  zeigt die Leiste eine gewöhnliche, nie hervorgehobene Schaltfläche, um sie kommentieren zu lassen. Die
  Leiste führt nie von Datei zu Datei und zählt nichts.
- *Dateien, die einen genaueren Blick lohnen*, gebildet aus dem, was bekannt ist: Importe gegen die
  Schichten und Wirkungen nach außen nach Namensliste (Fakten), Einstiegspunkte von Funktionen und
  Stellen nach außen aus dem Lagebild (KI-Aussagen). Die Liste steht auf der Startseite und sagt, dass
  sie keine Aufgabenliste ist.
- Reihenfolge: Dateien mit einem Widerspruch zuerst, dann nach Zahl der Gründe, Fakten vor Aussagen.
  Das ist eine Wahl, keine Rangfolge nach Risiko, und die Liste sagt das.
- Nicht vorgeschlagen, und genannt: Dateien außerhalb des Umfangs und Pfade des Lagebilds, die keine
  gelesene Datei sind. Eine fehlende Datei ist dadurch nicht unauffällig.
- Keine Schaltfläche in der Leiste sendet etwas; die Frage vor jedem Aufruf bleibt.
- Die Zusammenfassung des Projekts trägt je Datei die Arten der gefundenen Wirkung nach außen (gesucht
  nur in Code im Umfang).

**Ersetzt/geändert durch**

- Der geführte Weg endet seit 24 an der festgelegten Einstufung und führt weiter in die Prüfpunkte (36,
  55, 67). Der Schritt Rahmen kommt seit 28 zuerst. Ein Umfang, der enger ist als der Plan, wird zuerst
  genannt: 54.
- Beim Wiederöffnen führt ein Projekt auf die Seite „Wo Sie stehen“ (81), die nennt, was der Freigaberegel noch fehlt; der nächste Schritt bleibt in der Leiste.
- „Sichtung starten“ steht außer in der Leiste auch im Kasten auf der Startseite (82).

## 24. Einstufung in der App
2026-12-04

**Entscheidung**

- Die Einstufung bauen, nach einer Skizze, die angenommen wurde. Nur die Einstufung; Prüfpunkte,
  Befunde, Urteile, Rollen und Prüfbogen gehören nicht dazu.
- Schon vorher entschieden: die dreizehn Fragen S1 bis S13; Bestätigen per Häkchen; Vorbelegen aus
  dem, was ainalyxr lesen kann (3, 8); die Bedrohungsannahme als S12 (8); und die Tabelle, welcher Prüfpunkt
  wann gilt und wann er Pflicht ist (übernommen in 7).

**Verhalten** (mit der Skizze angenommen; Einzelheiten stammen vom Umsetzer)

- *Wo.* Ein Reiter und Schritt „Einstufung“, ein rechtes Fenster „Was daraus folgt“, ein Feld in der Statusleiste. Es
  gibt sie erst, wenn ein Lagebild vorliegt.
- *Vorbelegt mit Herkunft.* Jede Antwort ist vorbelegt und nennt ihre Herkunft: Fakt (von ainalyxr gelesen, mit bis zu
  drei Stellen), KI-Aussage (Lagebild), Vorgabe (eine Formulierung in einer Vorgabedatei) oder die eigene
  Festlegung des Nutzers. Der Nutzer bestätigt oder ändert; er füllt nichts aus.
- *Nichts gefunden.* Ein vorbelegtes „nein“ heißt nur „nichts gefunden“ und wird so gezeigt. Erst das Häkchen
  des Nutzers macht daraus ein „nein“, als seine Festlegung.
- *Widerspruch.* Steht ein Fakt gegen eine fehlende KI-Aussage, entscheidet der Fakt die Vorbelegung, und
  die Zeile nennt den Widerspruch. Sagt nur das Lagebild etwas, steht „ja“ mit dem Hinweis, dass es
  keine gelesene Stelle gibt.
- *Abweichung.* Wer ein vorbelegtes Ja oder Nein ändert, braucht einen Grund; ohne ihn lässt sich die Zeile nicht bestätigen.
- *Gesammelt bestätigen.* Ein Knopf bestätigt alle unauffälligen Zeilen. Zeilen mit Widerspruch, Abweichung oder
  geänderter Grundlage und Fragen ohne Vorschlag sind nicht dabei.
- *Ohne Vorschlag.* S10 (Schutzbedarf), S11 und S13 werden nicht vorgeschlagen; der Nutzer wählt.
- *Was daraus folgt.* Das rechte Fenster zählt, wie viele der 36 Punkte gelten, welche Pflicht sind, welche
  informieren, welche nicht gelten und warum. Bis zum Festlegen heißen die Zahlen vorläufig.
- *Festlegen.* Erst, wenn alle Antworten bestätigt sind. Danach lässt sich nichts ändern, bis „Einstufung
  ändern“ gedrückt wird.
- *Bindung.* Jede Bestätigung merkt sich, worauf sie beruhte. Ändert sich der gelesene Code oder das Lagebild so,
  dass eine Antwort anders vorbelegt würde, öffnet sich nur diese Antwort wieder; die anderen bleiben bestätigt. Eine
  festgelegte Einstufung gilt dann nicht mehr und sagt das.
- *Ablage.* `classification.json` in ainalyxrs Ordner zum Projekt. Eine beschädigte Datei wird nicht repariert;
  die Einstufung beginnt dann leer.
- *Aufrufe.* Die Einstufung schickt nichts an ein Modell; sie liest, was vorliegt.
- *Quellen der Fakten* (ohne KI, aus Namenslisten): lauschender Eingang, Netzzugriff, gestartete Programme,
  Daten schreiben, Nebenläufigkeit, Umgang mit Geheimnissen; Fremdpakete aus `package.json`,
  `pyproject.toml`, `requirements.txt`, `pom.xml`, `build.gradle`, `go.mod`, `Cargo.toml`; Tests nach Pfad;
  Zielumgebung und Ausschlüsse nach Wendungen in Vorgabedateien. Die Listen sind für Python,
  JavaScript, TypeScript und Java geschrieben und sind Hinweise, kein Beweis: Ein Treffer beweist die Zeile, nicht das Verhalten, und
  kein Treffer beweist nichts.

**Ausgelegt** (Abweichungen von der Skizze, beim Bauen entschieden)

1. Sechzehn Antworten statt dreizehn. Drei Prüfpunkte (UB3, TE2, LY1) hängen an Bedingungen, die die
   dreizehn Fragen nicht stellen: ob es Tests gibt, ob die Vorgabe eine Trennung verlangt, ob
   sie etwas ausdrücklich ausschließt. Sie werden wie Fragen bestätigt; sonst würde ein „nicht gefunden“
   einen Punkt ohne Festlegung des Nutzers abschalten.
2. S1 und S9 lassen sich durch eine eigene Formulierung des Nutzers ersetzen.
3. S2 und S5 werden nie aus dem Lagebild mit „ja“ vorbelegt: L8 sagt nicht, ob eine Verbindung angenommen
   oder aufgebaut wird, oder ob Daten gelesen oder geschrieben werden. Ein Eintrag dort bittet nur darum, hinzusehen.
4. DF3 und SE3 werden vereinfacht berechnet und sagen das (DF3 mit „S2 oder S3“, SE3 mit S4).
5. Enthält der Umfang Dateien, für die es keine Namenslisten gibt, nennt die Seite die Endungen und ihre Anzahl.
6. Festlegen wird verweigert, solange das Lagebild veraltet ist.
7. Es wird keine Rolle festgehalten; die Seite sagt, dass sie nicht angibt, wer die Einstufung festgelegt hat.

**Ersetzt/geändert durch**

- Katalog der Zielumgebung bei S13: 26. S2, S3, S9, S12 und S13 aus dem Rahmen vorbelegt: 28. Der geführte
  Weg endet jetzt bei der festgelegten Einstufung und ersetzt die Aussagen in 22 und 23.

## 25. „Kommentieren“ statt „erklären“
2026-12-04

**Entscheidung**

- Die Aktion, eine Datei erklären zu lassen, heißt „kommentieren lassen“ (englisch „comment“), einheitlich für
  Knopf, Zustand und Ergebnis: kommentiert, nicht kommentiert, Kommentar veraltet; „Code mit KI-Kommentar“.

**Verhalten**

- Geändert: UI-Texte und die zwei zugehörigen Dienstmeldungen. Wo das Wort allein mit
  Kommentaren im Quelltext verwechselt werden könnte, sagt die UI „KI-Kommentar“ oder „Kommentar der KI“. Die Sache selbst ist unverändert:
  KI-Text zwischen den Zeilen, in der Ansicht und nie in der Datei, als KI-Aussage gekennzeichnet (9).
- Nicht geändert: der Prompt (er sagt schon „du kommentierst“), Namen im Code und in gespeicherten Ergebnissen sowie ältere
  Dokumente, in denen „erklären“ weiter dasselbe meint.

## 26. Katalog der Zielumgebung
2026-12-04

**Entscheidung**

- S13 („Rahmen der Zielumgebung“) soll durch einen Katalog der Zielumgebung gefüllt und
  in die Prüfung gebracht werden. Zuerst wurde eine Skizze gemacht und angenommen. Gebaut wird nur der Katalog in der
  Einstufung.
- Schon vorher entschieden: der Katalog der Zielumgebung als dritte Quelle des Maßstabs (3); S13
  als Frage der Einstufung; die Freigaberegel (3).

**Verhalten** (mit der Skizze angenommen; Einzelheiten stammen vom Umsetzer)

- *Wo Kataloge liegen.* Bei ainalyxr, nie im geprüften Projekt: Ein Projekt, das seinen eigenen Maßstab mitbringt, prüft sich selbst. Kataloge sind Dateien im Ordner `kataloge` unter ainalyxrs Datenordner; die
  App nennt den Ordner und liest ihn bei jeder Anzeige neu. Es gibt keinen Importdialog, der Dateien des
  Rechners öffnet, und keine zweite Kopie, die von der Datei abweichen könnte.
- *Nur verschärfen.* Ein Katalog macht Punkte des festen Katalogs zur Pflicht und bringt eigene Punkte mit
  (EN1, EN2, …). Er schaltet keinen Punkt ab und macht keinen weniger streng; das Dateiformat hat dafür keinen Schlüssel.
  Ein Punkt, der für das Projekt nicht gilt, wird durch den Katalog nicht zur Pflicht, und das wird
  gesagt.
- *Eigene Punkte.* Nur Text oder mit einer von drei Regeln: eine Art von Wirkung verbieten, Fremdpakete
  auf eine Liste beschränken, die Stellen einer Art zeigen. Die Arten sind die, die ainalyxr ohne KI liest: Netz,
  Programme, eingehend, schreibend, nebenläufig. Eigene Punkte gelten immer; der Katalog sagt, ob sie
  Pflicht sind.
- *Abgleich* ohne KI gegen das, was ainalyxr gelesen hat. Ergebnisse neben „nur Text“: Eine Regel steht gegen
  eine gelesene Stelle (mit Sprung), nichts gefunden, alle Pakete auf der Liste, Stellen gezeigt. Ein Abgleich ist kein
  Urteil; „nichts gefunden“ heißt nie „eingehalten“ und wird so gezeigt.
- *Herkunft.* „Zielumgebung“ ist eine fünfte Herkunft neben Fakt, KI-Aussage, Vorgabe und der Festlegung des Nutzers,
  mit eigener Farbe. Was aus einem Katalog kommt, ist die Aussage des Betreibers, nicht
  die von ainalyxr.
- *Was daraus folgt* zählt die Punkte der Umgebung, nennt ihre Pflichtpunkte gesondert und sagt, womit
  gezählt wurde. Mit einem Katalog heißt „darf“ „darf in diese Umgebung“.
- *Eine Umgebung.* Genau ein Katalog oder keiner je Einstufung.
- *Bindung.* Die Bestätigung von S13 ist an den Inhalt der Datei gebunden (SHA-256). Ändert er sich, öffnet sich S13
  wieder, eine festgelegte Einstufung gilt nicht mehr, und ainalyxr nennt, was sich geändert hat, durch Vergleich mit
  der Kopie, die es beim Bestätigen mit der Einstufung abgelegt hat.
- *Dateiformat.* JSON mit deutschen Schlüsseln und einer Formatnummer (dokumentiert bei der Engineering-Dokumentation). Eine Datei
  wird ganz gelesen oder gar nicht: Ein unbekannter Schlüssel, ein falscher Typ, ein unbekannter Punkt oder eine doppelte Kennung macht sie
  unlesbar; S13 nennt die Datei mit der Stelle des Fehlers und bietet sie nicht an. Nichts wird repariert
  oder übersprungen (16): Eine stillschweigend weggelassene Regel sähe aus wie eine eingehaltene. Symbolische Links werden nicht gelesen. Ist
  ein gewählter Katalog weg oder unlesbar, zählen seine Punkte nicht, S13 sagt das und muss
  neu beantwortet werden.
- Grenzen, die die App nennt: Der Abgleich gleicht Namen aus Listen nur für Python, JavaScript, TypeScript und
  Java ab; Paketnamen werden ohne Beachtung der Groß- und Kleinschreibung aus den Projektdateien verglichen, ohne Versionen oder
  transitive Pakete; ein Treffer beweist die Zeile, nicht das Verhalten; wer S13 bestätigt hat, wird nicht festgehalten.

**Offen, nicht entschieden**: wer einen Katalog schreibt und pflegt und woher ainalyxr weiß, dass er vom
Betreiber kommt; mehrere Zielumgebungen je Projekt; welche Regeln Betreiber brauchen; welche Rolle ein
Restrisiko an einem Umgebungspunkt akzeptiert; wo Katalog und Abgleich im Prüfbogen stehen.

**Ersetzt/geändert durch**

- Bild der Umgebung: 27. Die Umgebung wird seit 28 im Rahmen gewählt. EN-Punkte werden in 36 zu
  Prüfpunkten. Präfix in 44 von der alten Kennung in EN umbenannt; eine Datei, die noch das alte Präfix verwendet, wird abgelehnt.
  Der Formatschlüssel wurde mit dem Produkt umbenannt (46).
- Der Katalog ist die Angabe des Anwenders von ainalyxr, mit einem Editor für Punkte und Regeln; Platz in
  Prüfbogen und Bericht; Restrisiko mit den Rollen; Regeln mit dem Editor: 72.

## 27. Bild der Umgebung
2026-12-04

**Entscheidung**

- Eine Umgebung lässt sich als anklickbares Bild beschreiben: Zonen, Knoten, Dienste und Wege (Server,
  Arbeitsplätze und so weiter) lassen sich hinzufügen und entfernen. Die Art eines Knotens ist frei erweiterbar. Eine Skizze wurde
  angenommen; gebaut wird nur das Bild innerhalb des Katalogs.

**Verhalten** (mit der Skizze angenommen; Einzelheiten stammen vom Umsetzer)

- *Was ein Bild ist.* Zonen von außen nach innen, Knoten in Zonen, Dienste an Knoten (Protokoll und
  Port am Dienst), Wege dazwischen. Ein Weg führt von einem Knoten zu einem Dienst eines anderen Knotens und hat eine
  Richtung.
- *Beschreiben* durch Klicken: Zonen, Knoten, Dienste und Wege lassen sich hinzufügen, ändern und entfernen; Zonen nach
  außen und innen verschieben. ainalyxr ordnet das Bild an; nichts wird von Hand gezeichnet. Wer einen Knoten entfernt, entfernt seine
  Dienste und die Wege von und zu ihnen. Eine Zone lässt sich erst entfernen, wenn kein Knoten mehr in ihr steht.
- *Art des Knotens.* Freier Text mit Vorschlägen (Server, Arbeitsplatz, fremder Dienst, fremde Nutzer) und einem
  eigenen Eintrag. „Fremd“ ist ein eigenes Häkchen. Die Art wirkt sich nicht auf den Abgleich aus.
- *Wessen Aussage.* Das Bild ist die Aussage des Betreibers über die Umgebung. ainalyxr prüft sie
  nicht und sagt das über dem Bild.
- *Position des Projekts.* Der Prüfer setzt das Projekt mit einem Klick auf einen Knoten oder dort als Dienst.
  ainalyxr schlägt nichts vor: Wo die Software laufen soll, steht nicht im Code.
- *Abgleich* ohne KI: von ainalyxr gelesene Netzzugriffe gegen die Wege vom Knoten des Projekts; ein
  lauschender Eingang gegen die Position als Dienst. Zustände: passt zu einem Weg, passt nach Protokoll, nur über einen
  Zwischenknoten, kein Weg. Ein Abgleich ist kein Urteil; „kein Weg“ heißt „im Bild nicht eingezeichnet“, nie
  „gesperrt“.
- *Nur verschärfen.* Das Bild macht nichts zur Pflicht und schaltet nichts ab. Ein Katalogpunkt kann sich
  mit einer vierten Regel darauf beziehen, `wege`: Verbindungen nur entlang eingezeichneter Wege (`hinaus`), erreichbar nur als
  eingezeichneter Dienst (`herein`).
- *Was daraus folgt* zeigt die Position, die Wege hinaus, von wo das Projekt erreichbar ist, und den Abgleich
  in einer Zeile.

**Ausgelegt** (wo die Skizze schwieg oder der Bau abweicht)

- ainalyxr schreibt Katalogdateien, und nur auf einen Klick: „Neue Zielumgebung anlegen“ (eine neue Datei mit einem
  leeren Bild, die nie eine vorhandene ersetzt) und „Speichern“ im Bild (nur in die Datei, aus der es
  geöffnet wurde, und nur, wenn diese Datei noch denselben Inhalt hat). Was es schreibt, wird so streng geprüft
  wie jede Datei, die es liest.
- Beschreiben ist ein Entwurf mit Speichern und Verwerfen. Gezeigt und verglichen wird immer der gespeicherte Stand, damit
  sich S13 einmal je gespeicherter Fassung wieder öffnet, nicht bei jedem Klick. Ist das Feld der Fassung eine Zahl, schlägt die App
  die nächste vor.
- Punkte und Regeln schreibt weiter der Betreiber in die Datei; die App hat keine Eingabe dafür. Ohne
  einen Punkt, der `wege` verwendet, wird der Abgleich gezeigt, zählt aber bei keinem Punkt.
- Eingehendes wird nur danach verglichen, ob das Projekt als Dienst gesetzt ist; Ports und Protokolle im Code
  werden nicht verglichen.
- Aussagen von L8 über das Netz stehen neben einer Zeile des Abgleichs, wenn sie dieselbe Datei nennen, sonst
  gesondert. ainalyxr ordnet nie Wörter Knoten zu (16: nie allein nach Namen zusammenführen).
- Protokolle sind freier Text mit Vorschlägen; bei einem Protokoll ohne bekannten Bibliotheksnamen warnt die App,
  dass nichts Gelesenes je dazu passen wird.
- Die Namensliste „Netz“ wurde um Bibliotheken erweitert, aus denen sich ein Protokoll lesen lässt (Datenbank-, Mail-,
  FTP-, LDAP-, Message-Queue-Bibliotheken). Das ändert, was S3 und die Regel „verboten: Netz“ finden.
- Form 2 der Datei mit dem Schlüssel `umgebung`; Form 1 wird weiter gelesen. Ein Katalog der Form 2 darf
  allein aus dem Bild bestehen. Auch das Bild wird ganz gelesen oder gar nicht: Eine unbekannte Zone, ein Weg ins Nichts, ein
  Weg zum eigenen Knoten, ein doppelter Weg oder eine doppelte Kennung macht die Datei unlesbar. Grenzen: 12 Zonen, 200
  Knoten, 30 Dienste je Knoten, 1000 Wege.
- *Bindung.* Speichern ändert den Inhalt der Datei: S13 öffnet sich wieder, eine festgelegte Einstufung gilt nicht mehr,
  und ainalyxr nennt, was sich im Bild geändert hat. Auch das Setzen, Verschieben oder Entfernen der Position des Projekts
  öffnet S13 wieder. Gibt es den Knoten oder Dienst der Position nicht mehr, sagt ainalyxr das, und der Abgleich
  der Wege fehlt, bis das Projekt wieder gesetzt ist.
- Grenzen, die die App nennt: Das Protokoll wird aus dem Bibliotheksnamen gelesen, das Ziel nur, wo die Adresse
  wörtlich in derselben Zeile steht; ein Netzlaufwerk sieht aus wie eine Datei; „kein Weg“ sagt nicht, dass die
  Verbindung scheitert, und „passt zu einem Weg“ sagt nicht, dass sie erlaubt ist; ob Code einen Zwischenknoten nutzt und
  ob dieser Knoten weiterleitet, sagen weder Bild noch Code.

**Offen, nicht entschieden**: wer eine Umgebung beschreibt und woher ainalyxr weiß, dass das Bild vom
Betreiber kommt; Firewall-Regeln, Rechte, Benutzer und Betriebssysteme im Bild; mehrere Positionen eines
Projekts; Konfiguration lesen, um Ziele zu finden; ob die Zone des Projekts einen Schutzbedarf nahelegt;
Proxys als eigener Zustand; Punkte und Regeln in der App bearbeiten; Platz im Prüfbogen.

**Ersetzt/geändert durch**

- Die Position gehört seit 28 zum Rahmen des Projekts, nicht zur Einstufung.
- Das Bild ist die Angabe des Anwenders von ainalyxr; in Prüfbogen und Bericht; kein Schutzbedarf aus der Zone;
  Firewallregeln, Rechte, Benutzer, Betriebssysteme, Proxys und Ziele aus der Konfiguration beauftragt: 72.

## 28. Rahmen zuerst: Zielumgebung vor der ersten Frage
2026-12-04, Nachträge am selben Tag

**Entscheidung**

- Die Zielumgebung muss viel früher gesetzt und von Anfang an berücksichtigt werden: Software auf einem Einzelplatz-Rechner
  verdient eine andere Bewertung als ein Dienst in einem Netz. Eine Skizze mit zwei Teilen wurde
  angenommen; Teil 1 ist beauftragt und gebaut. Teil 2 (eine KI-Frage „in dieser Umgebung“, KI-Ergebnisse gebunden
  an die Umgebung, eine Tabelle, was eine Änderung veralten lässt) ist nicht beauftragt.

**Verhalten** (mit der Skizze angenommen; Einzelheiten stammen vom Umsetzer)

- *Schritt „Rahmen“.* Ein eigener Schritt zwischen „Lesen“ und „Sichtung“, mit eigener Seite und zwei Einstellungen: der
  Zielumgebung und der Bedrohungsannahme. Wer ein Projekt ohne vollständigen Rahmen öffnet, sieht zuerst diese
  Seite.
- *Antworten.* Einzelplatz ohne Netz, Arbeitsplatz im Intranet, Dienst im Intranet, Dienst
  aus dem Internet erreichbar, Umgebung eines Betreibers, noch nicht bekannt. ainalyxr schlägt keine vor: Wo die
  Software laufen soll, steht nicht im Code.
- *Was gelesen wurde.* Über den Antworten steht, was ohne KI gelesen wurde (Stellen, die Verbindungen annehmen,
  aufs Netz zugreifen, Daten schreiben, ein Programm starten). Jede Antwort zeigt, wie viele ihrer Regeln gegen
  etwas Gelesenes stehen, mit Sprung zur Stelle. Steht nichts dagegen, sagt die Seite, dass das nicht
  heißt, dass die Antwort passt.
- *Vor der ersten Frage.* Ohne gesetzte Zielumgebung geht keine Frage an ein Modell; der Dienst
  verweigert sie, nicht nur die UI. „Noch nicht bekannt“ ist eine Antwort.
- *Leiste „Geprüft für“* über der Arbeit auf jeder Seite: Zielumgebung, mit einem Bild auch Knoten und
  Dienst, dazu die Bedrohungsannahme, mit einem Weg zum Ändern. Fehlt etwas, sagt die Leiste das.
- *Umgebung eines Betreibers* öffnet die Kataloge: wählen, anlegen, das Projekt auf einen Knoten setzen. Katalog,
  Bild und Abgleich sind wie in 26 und 27.
- *Pflichtpunkte* folgen aus der Umgebung, sobald sie gesetzt ist, nicht erst mit der Bestätigung von S13.
  Das rechte Fenster zeigt vor dem Lagebild, was die Umgebung zur Pflicht macht und mitbringt; der
  Abgleich ohne KI steht vor dem Lagebild zur Verfügung.
- *Vorgeschlagene Dateien.* Dateien, bei denen etwas Gelesenes gegen die Umgebung steht, kommen zuerst und tragen den
  Grund mit eigener Markierung.
- *Die Einstufung bestätigt nur.* S2, S3, S9 und S13 werden aus dem Rahmen vorbelegt. S12 und S13 haben in der
  Einstufung keine Auswahl; sie zeigen die Einstellung und führen zum Rahmen.
- *Zwei Schichten.* Lagebild und Kommentare fragen das Modell wie bisher ohne die Zielumgebung. Sie bleiben
  gültig, wenn sich die Umgebung ändert, und sagen nichts über sie. Die App sagt das im Rahmen und bei jeder
  Frage vor dem Senden.
- *Nur verschärfen.* Keine Lage und kein Katalog schaltet einen Punkt des festen Katalogs ab, auch nicht der
  Einzelplatz-Rechner ohne Netz.

**Wie die Umgebung in die Einstufung eingeht** (vom Umsetzer gewählt): Sie setzt Häkchen, nimmt nie welche weg.

- S2 „nimmt Verbindungen an“: Sagt die Umgebung, dass das Projekt dort ein Dienst ist, wird „ja“ vorbelegt, auch
  wenn nichts Lauschendes gelesen wurde, und die Zeile sagt das. Sagt sie, dass das Projekt keine Verbindungen annimmt, und
  wurde ein lauschender Eingang gelesen, bleibt „ja“, weil die Stelle im Projekt steht, und die Zeile nennt den
  Widerspruch.
- S3 „geht selbst ins Netz“: Die Umgebung belegt nichts vor; ein erreichbares Netz ist kein genutztes
  Netz. Nur „kein Netz“ gegen einen gelesenen Netzzugriff wird als Widerspruch genannt.
- Ein Bild sagt nie „kein Netz“: Ein fehlender Weg ist nicht eingezeichnet, nie gesperrt. Ob das Projekt dort ein
  Dienst ist, folgt aus der gesetzten Position; ohne Position sagt das Bild nichts über das
  Projekt.
- S9 wird mit Name und Beschreibung der Umgebung vorbelegt und lässt sich durch die Worte des Nutzers ersetzen. S13
  ist der Name aus dem Rahmen.
- Zur Grundlage der Antworten gehört die Umgebung. Wer sie ändert, öffnet die Antworten wieder, die auf ihr beruhen, und eine festgelegte
  Einstufung gilt nicht mehr.

**Die einfachen Lagen sind ein Vorschlag, keine Entscheidung.** Sie sind in ainalyxr eingebaut und verhalten sich wie ein
Katalog. Welche Punkte sie zur Pflicht machen und welche eigenen Punkte (SN1 bis SN5) sie mitbringen, hat der
Umsetzer gewählt. Die App kennzeichnet das an der Antwort, auf der Seite der Umgebung und im rechten Fenster. Eine
Bestätigung von S13 ist an die Nummer des Vorschlags gebunden.

**Ausgelegt** (wo der Bau von früher oder von der Skizze abweicht)

- Umgebung und Position gehören zum Projekt im Rahmen; die Einstufung zeigt sie und lässt sie
  bestätigen. Eine frühere Antwort auf S13 und eine frühere Position werden nicht übernommen: Eine stillschweigend übernommene Umgebung
  wäre eine Einstellung, die der Nutzer nicht vorgenommen hat. Auch ein Projekt mit Lagebild braucht den Rahmen, bevor die nächste
  Frage an ein Modell geht.
- Gezählt werden die Regeln einer Lage, gegen die etwas Gelesenes steht, mit höchstens drei Stellen je
  Antwort, mit demselben Abgleich wie bei einem Katalog.
- SN3 zeigt die Stellen mit Netzzugriff und entscheidet nichts; ob ein Ziel im eigenen Netz liegt, wird
  nicht gelesen.
- Ein neuer Katalog wird im Rahmen unter „Umgebung eines Betreibers“ angelegt und dann für das
  Projekt gewählt.
- Bei festgelegter Einstufung sind die Antworten gesperrt, bis der Nutzer „Zielumgebung trotzdem ändern“
  wählt; die Seite sagt vorher, was das bewirkt. Der Dienst erzwingt die Sperre nicht: Eine Änderung öffnet
  die Antworten wieder und macht die Einstufung ungültig, sodass nichts stillschweigend gültig bleibt.
- Der Name `keiner.json` ist für eine Katalogdatei erlaubt, da „keiner“ keine
  Antwort auf S13 mehr ist und „noch nicht bekannt“ keine Datei ist.
- „Noch nicht bekannt“: Es gelten nur die Vorgabe und der feste Katalog. Die Seite sagt, dass das Ergebnis der Prüfung dann
  nichts darüber sagt, ob die Software in eine bestimmte Umgebung darf. S13 trägt den Wert
  sichtbar; nichts liest ihn als „keine Zielumgebung nötig“.
- Ist der gewählte Katalog weg, ist der Rahmen unvollständig und nie erledigt, die Leiste sagt das, die
  Punkte des Katalogs zählen nicht, und S13 hat keinen Wert. Dasselbe gilt für eine Position, die es im Bild nicht mehr
  gibt.
- Das Wort „Rahmen“ hat hier eine dritte Bedeutung neben dem festen Rahmen der acht Fragen des Lagebilds (8) und
  dem Namen von S13.
- Grenzen, die die App nennt: Die Umgebung geht in keinen Prompt ein; ein Treffer beweist eine Zeile, nicht Verhalten, und kein Treffer
  heißt nicht Abwesenheit; höchstens drei Stellen je Punkt werden verglichen; die einfachen Lagen kennen keine
  Mischformen.

**Nachtrag 1 (selber Tag): was an einer Antwort steht.** Ein bloßer Satz wie „etwas Gelesenes steht dagegen:
eine Regel“ las sich wie ein Urteil. Jetzt sagt die Antwort, was die Umgebung sagt, was ainalyxr gelesen hat und
wo (zum Beispiel: Diese Lage umfasst „Geht nicht ins Netz“ (SN1); ainalyxr hat einen Netzzugriff
an einer Stelle in einer Datei gelesen), gefolgt vom Hinweis, dass dies ein Abgleich von Namen ist, kein Urteil.
Mehr als drei Punkte werden nicht einzeln aufgeführt; die Seite sagt, wie viele es noch sind.

**Nachtrag 2 (selber Tag): Die Seite fragt.** Die Seite des Rahmens war gut gegliedert, aber nicht klar ein Ort, an dem
man wählen muss. Neu gebaut nach einer anklickbaren Skizze, die im Gespräch gezeigt wurde:

- Zwei nummerierte Fragen, „Wo soll die Software laufen?“ und „Wovon geht die Prüfung aus?“, mit der
  Zahl der offenen Fragen darüber.
- Jede Antwort ist eine Zeile mit einem Optionsfeld, das die gespeicherte Antwort zeigt, nicht den Klick: Verweigert der Dienst
  eine Änderung, sieht sie nicht erledigt aus.
- Die erste unbeantwortete Frage ist umrandet und bittet um eine Antwort. Eine beantwortete Frage klappt zu einer
  Zeile mit „Ändern“ zusammen; die nächste rückt nach oben.
- An einer Antwort steht nur, was im Code gegen sie spricht, in einer Zeile mit der Stelle. Pflichtpunkte
  und der vollständige Abgleich stehen an der gewählten Antwort und im rechten Fenster. Unter den Antworten steht einmal:
  Steht an einer Antwort nichts Rotes, hat ainalyxr nichts gegen sie gelesen, und das heißt nicht, dass sie passt.
- Die Umgebung eines Betreibers öffnet eine zweite Wahl, „Welcher Katalog?“; bis einer gewählt ist, bleibt die bisherige
  Antwort gültig, und die Seite sagt das.
- Sind beide Fragen beantwortet, führt ein Knopf zum nächsten Schritt. „Was eine Änderung später bewirkt“ lässt sich
  zuklappen; der Satz, dass die KI die Umgebung nicht erfährt, bleibt sichtbar.

**Nachtrag 3: lange Fundstellen umbrechen.** Ein Verweis auf eine Fundstelle an einer Antwort und in der
ausführlichen Liste bricht an seinen Schrägstrichen um. Er wird nicht gekürzt; der volle Pfad und der Klick bleiben. Jeder Verweis
ist ein eigener Block; der Browser darf auch an einem Bindestrich umbrechen, und ein einzelnes Segment, das breiter ist als die Zeile,
bricht in sich um.

**Offen, nicht entschieden**: Teil 2 der Skizze; die einfachen Lagen und ihre Punkte; ob eine Umgebung
einen Punkt abschalten darf (bisher: nein); ob die Umgebung in die Prompts des Lagebilds eingehen soll (die gebaute
Variante ist „zwei Schichten“); ob ein Projekt eine frühere Antwort auf S13 übernehmen soll.

**Ersetzt/geändert durch**

- Weitere Lagen: 30 und 49. Die Bedrohungsannahme nur im Rahmen ändern: 52.
- Einen Punkt abschalten: nie; die Umgebung bleibt aus den Prompts des Lagebilds; kein S13 aus einem anderen
  Projekt; die einfachen Lagen angenommen; Teil 2 bleibt Idee: 72.

## 29. Analysewerkzeuge in einem geprüften Verzeichnis, Stufe 1
2026-12-04

**Entscheidung**

- Geprüfte Verzeichnisse können Bruchstücke von Analysewerkzeugen wie REA oder Ghidra enthalten, womöglich neben
  rekonstruierter Software. Sie sollen gefunden, aber nicht in die Prüfung des Produkts aufgenommen werden. Die bestätigte
  Lesart: Werkzeuge und ihre Reste sind nicht das Produkt; ainalyxr erkennt sie beim Lesen ohne KI,
  nennt sie mit Stelle und Grund; sie gehen an kein Modell und in keinen gelesenen Fakt, fehlen aber nie
  ungesagt; sie sind vorab ausgeschlossen, und der Nutzer kann sie wieder hereinnehmen.
- Stufe 1 (benannte Werkzeuge an festen Merkmalen) ist gebaut. Stufe 2 (fremde Projekte im Projekt allgemein)
  ist nicht beauftragt.

**Verhalten**

- Feste Merkmale, in beliebiger Tiefe:
  - Ghidra installiert: `ghidraRun` und `Ghidra/application.properties` im selben Ordner; der ganze Ordner
    gehört dazu.
  - Ghidra-Projekt: `X.gpr` mit einem Ordner `X.rep` daneben; beide.
  - REA-Quelltext: eine `package.json` mit dem Namen `rea-agents`; der Ordner dieser Datei.
  - REA installiert: `node_modules/rea-agents/package.json`; der Ordner `rea-agents`.
  - REA installiert: eine `package.json` mit `rea-agents` als einziger Abhängigkeit; der ganze Ordner, auch wenn sein
    `node_modules` nicht gelesen wurde.
- Das Wurzelverzeichnis selbst ist nie ein Fund: Wer Ghidra oder REA prüft, prüft das Produkt. Was
  in einem anderen Fund liegt, wird nicht ein zweites Mal genannt.
- *Beim ersten Sehen ausgeschlossen.* Eine erkannte Stelle kommt beim Öffnen einmal zu den ausgeschlossenen Ordnern, auch in einem
  Projekt, dessen Umfang schon gespeichert war. ainalyxr merkt sich, welche Stellen es so behandelt hat; eine, die der Nutzer
  wieder hereinnimmt, bleibt drin.
- *Der Plan bringt nichts zurück.* Wird der Vorschlag der Sichtung auf den Umfang angewendet, bleiben ausgeschlossene Werkzeuge
  draußen. Nur der Nutzer nimmt sie herein.
- *Fenster Umfang.* Ein Block „Analysewerkzeuge“: je Fund das Werkzeug, die Zahl der Dateien, die Stellen, der Zustand
  (ausgeschlossen, über einen übergeordneten Ordner ausgeschlossen oder wie viele Dateien im Umfang sind) und „erkannt an“ mit dem
  Merkmal. Ein Häkchen nimmt einen Fund herein oder schließt ihn aus. Darunter steht, welche Werkzeuge ainalyxr überhaupt kennt, und dass
  „nichts erkannt“ nicht heißt, dass keines da ist. Das Fenster der Dateien zeigt, wie viele erkannt und
  ausgeschlossen wurden.
- *Sichtung.* Ausgeschlossene Werkzeuge erscheinen in keiner Liste des Prompts. Ein eigener Abschnitt nennt sie mit Stelle,
  Art und Zahl der Dateien und sagt, dass ihre Dateien an kein Modell gehen und nicht als Bereich oder Teil genannt werden dürfen.
  Hereingenommene erscheinen wie jede andere Datei.
- Gelesene Fakten (Rahmen, Einstufung, Abgleiche) entstehen nur aus dem Umfang; ein ausgeschlossenes Werkzeug zählt
  dort nicht.
- Nicht erkannt: Ergebnisse von Analysen (Exporte, Listings, Berichte), dekompilierter Code zwischen den Dateien des Produkts,
  die rekonstruierte Software selbst, andere Werkzeuge. Sie haben keine festen Merkmale; der Nutzer schließt sie im
  Umfang aus.

**Ausgelegt**

- Die Merkmale und Namen der Funde; dass ein Ordner, der nur REA installiert, ganz als REA zählt; dass das
  Ausschließen beim ersten Sehen auch für einen gespeicherten Umfang gilt und in ainalyxrs Projektdatei vermerkt wird (nie
  im geprüften Verzeichnis); dass die Sichtung ausgeschlossene Werkzeuge nennt, statt sie zu verstecken; dass erkannte
  Stellen nicht noch einmal bei den Ordnern aufgeführt werden.
- Bekannte Wirkung: Wird ein Projekt mit gespeichertem Umfang zum ersten Mal mit dieser Version geöffnet, ändert sich der Umfang
  einmal; Ergebnisse, die an den alten Umfang gebunden sind, können veralten. Eine andere Version von Ghidra oder REA mit anderen
  Dateien wird nicht erkannt.

**Ersetzt/geändert durch**

- „Umfang wie geplant setzen“ behält die Entscheidungen des Nutzers zu Werkzeugen: 54.
- Stufe 2, fremde Projekte im Projekt, als Hinweis an festen Merkmalen gebaut, nie von selbst ausgeschlossen: 74.

## 30. Drei notierte Mängel behoben
2026-12-04

**Entscheidung**

- Drei Mängel beheben, die der Maintainer früher am selben Tag notiert hatte.

**Verhalten**

1. *Öffnen leert zuerst die Ansicht.* Bei „Öffnen“ verschwindet alles vom bisherigen Projekt aus der Ansicht
   (Dateien, Lagebild, offene Dateien, Meldungen, angehaltene Aufrufe, eine offene Frage vor einem Aufruf). An seiner Stelle steht ein
   Hinweis, dass das Verzeichnis gelesen wird, mit dem Pfad, und dass laufende Analysen des bisherigen Projekts
   weiterlaufen und unter „Analysen“ erscheinen werden. Scheitert das Öffnen oder wird es abgebrochen, bleibt das bisherige Projekt
   im Dienst geöffnet (19), seine Ansicht kommt zurück, der eingegebene Pfad bleibt zum Korrigieren stehen, und die Meldung nennt
   den Grund. Ausgelegt: was zur Ansicht gehört; dass sie bei einem Fehlschlag zurückkommt, statt leer zu bleiben;
   dass die Meldungen des bisherigen Projekts gehen, sobald das neue geöffnet ist.
2. *Lage „Einzelplatz mit Internetanschluss“.* Punkte, die der Maintainer aus einem Vorschlag gewählt hat:
   Pflicht RE1 (Ausfall der Gegenstelle); eigene Punkte SN2 „Nimmt keine Verbindungen an“ und SN5 „Nichts geht
   unverschlüsselt über das Netz“. Die Lage sagt über das Projekt: nimmt keine Verbindungen an, ein Netz
   ist erreichbar. Anders als „Arbeitsplatz im Intranet“ bringt sie nicht SN3 (nur eigenes Netz) mit, sondern SN5. Sie
   steht an zweiter Stelle, nach „Einzelplatz ohne Netz“. Die Lagen sind jetzt Vorschlag 2: Eine Bestätigung von S13,
   die an Vorschlag 1 gebunden ist, öffnet sich wieder, auch in einem Projekt, das eine andere Lage gewählt hat. Die Lagen
   bleiben als Ganzes ein Vorschlag, und die App sagt das.
3. *Meldungen nennen jeden Fehlschlag.* Ein neuer Fehlschlag ersetzte früher einen älteren, entgegen 16. Jetzt ist „Meldungen“
   eine Liste: Jeder gescheiterte Aufruf hat einen eigenen Eintrag; ein neuerer Fehlschlag desselben Aufrufs ersetzt nur seinen älteren;
   abgebrochene Aufrufe teilen sich einen Eintrag; gelingt ein Aufruf später, verschwindet, was über ihn gesagt wurde (aus einem
   geteilten Eintrag nur dieser Aufruf). Eine Meldung ohne Aufruf (zum Beispiel eine verweigerte Änderung) wird aufgeführt und nicht
   mit demselben Text doppelt gezeigt. Jede Meldung lässt sich schließen; bei mehreren gibt es „Alle schließen“. Die Statusleiste
   zählt alle.

**Ersetzt/geändert durch**

- Eine sechste Lage: 49 (Vorschlag 3).

## 31. Zuletzt geöffnet, Export, Löschen
2026-12-04

**Entscheidung**

- Vorhandene Projekte lassen sich aus einer Verlaufsliste wählen, wie in JetBrains-IDEs. Ein Projekt lässt sich als
  Paket zum Aufbewahren exportieren und aus ainalyxr löschen. Bestätigte Lesart: Das Paket enthält nur die Ergebnisse von ainalyxr,
  nie den Quelltext; ein ZIP, geschrieben ohne neue Abhängigkeit; ein Paket zu importieren gehört nicht dazu.

**Verhalten**

- *Zuletzt geöffnet.* Die Liste kommt aus ainalyxrs eigener Ablage (`projects/` im Datenordner), nicht aus
  dem Browser, und ist in Browser und Desktop-App dieselbe. Sie steht auf der Startseite und hinter einem Knopf
  neben „Öffnen“; in der Desktop-App auch im Menü „Ablage“. Jede Zeile nennt den Pfad, den Stand (Rahmen,
  Sichtung, Lagebilder der Teile, Lagebild, Einstufung, Kommentare) und wann das Projekt zuletzt geöffnet wurde; das
  geöffnete ist markiert; ein Verzeichnis, das es nicht mehr gibt, ist als nicht gefunden markiert. ainalyxr schreibt die Zeit bei jedem Öffnen nach
  `opened.json` im Ordner des Projekts; bei älteren Projekten steht dort die letzte Änderung,
  so gekennzeichnet.
- *Export.* Ein ZIP mit allem, was ainalyxr über das Projekt gespeichert hat (unter `daten/`), und `inhalt.json` mit
  Datum, Pfad, Kennung sowie Größe und SHA-256 jeder Datei, dazu dem Hinweis, dass der Quelltext nicht enthalten ist, aber
  Antworten und Kommentare Auszüge enthalten können. Kataloge der Zielumgebung gehören allen Projekten und sind
  nicht enthalten. Die Desktop-App fragt, wohin gespeichert werden soll, und schreibt die Datei selbst; der Browser erhält einen
  Download. Das Archiv wird mit dem geschrieben, was Node mitbringt; keine neue Abhängigkeit.
- *Löschen.* Gelöscht wird nur ainalyxrs Ordner zum Projekt, nie das Verzeichnis des Projekts und kein
  Katalog. Die Zeile sagt zuerst, was verloren geht (Zahl und Größe der Dateien, der Stand), dass es sich nicht
  rückgängig machen lässt und was bleibt, mit „Vorher exportieren“, „Endgültig löschen“ und „Nicht löschen“. Verweigert, solange eine
  Analyse des Projekts läuft oder ein Projekt geöffnet wird. Ist es das geöffnete Projekt, wird es geschlossen.

**Ausgelegt**

- Die Form von `inhalt.json` und das Muster des Dateinamens (Produktname, Ordnername, Datum); dass ein Fehlschlag beim
  Vermerken des Öffnens das Öffnen nicht scheitern lässt; dass die Kennung, die das Desktop-Fenster für einen Export schickt, auf die
  Form einer Kennung geprüft wird und der Speicherpfad nur aus dem Dialog kommt; dass Links und andere besondere Dateien im
  Ordner aus dem Paket weggelassen und in `inhalt.json` als weggelassen aufgeführt werden; Tastenkürzel und Menüname.

**Nicht gebaut**: ein Paket importieren; ein verschobenes Verzeichnis einem gespeicherten Projekt zuordnen; ob gespeicherte Ergebnisse
zum heutigen Stand passen (das zeigt sich erst beim Öffnen).

**Ersetzt/geändert durch**

- Notizen, Prüfdaten, verworfene Antworten und Verbrauch gehören ebenfalls zum Export: 34, 36, 57, 59.
- Die obere Leiste hat kein „Zuletzt geöffnet“ mehr; die Liste steht auf der Startseite und im Menü „Ablage“: 76.

## 32. Die Prompts zeigen
2026-12-04

**Entscheidung**

- ainalyxr zeigt die Prompts, die es verwendet. Sie müssen nicht funktionsfähig sein: Zu analysierendes Material wird als
  Platzhalter gezeigt.

**Verhalten**

- Eine Ansicht „Prompts“ neben „Zuletzt geöffnet“, auch ohne geöffnetes Projekt. Sie zeigt jeden Prompt, den ainalyxr
  sendet (damals fünf: Sichtung, Lagebild eines Teils, Zusammenfassung der Teile, Lagebild in einem Aufruf, eine
  Datei kommentieren), jeden mit der Angabe, wann er gesendet wird und was eingesetzt wird.
- Der feste Text steht wörtlich da. Wo Material aus dem Projekt oder aus früheren Antworten eingesetzt wird, sagt ein
  Platzhalter `‹…›`, was dort steht, auch bei Abschnitten, die nur unter einer Bedingung erscheinen oder
  ab einer Größe gekürzt werden.
- Die Ansicht sagt, dass sie zeigt, was ainalyxr dem Client übergibt, und dass der Client Dinge hinzufügt, die ainalyxr
  nicht sieht: ein Agent seinen eigenen System-Prompt, LM Studio die Chat-Vorlage des Modells. ainalyxr selbst fügt
  nichts hinzu (für alle drei Anbindungen geprüft).
- Jede Frage vor einem Aufruf verweist auf den Prompt, den ihr Aufruf sendet. Hat die Sichtung nur einen Teil geplant, ist das
  der Prompt „Lagebild in einem Aufruf“.
- Nur lesbar, als Text, nie als HTML. Die Fassung mit Platzhaltern wird nie gesendet.
- Prompts sind so gebaut, dass fester Text und Plätze für Material getrennt sind. Der gesendete Prompt und die gezeigte
  Vorlage kommen aus denselben Funktionen, einmal aus dem Projekt gefüllt, einmal mit Platzhaltern. Es gibt keine
  zweite Kopie, die von dem abweichen könnte, was gesendet wird.

**Ausgelegt**

- Die Zeichen `‹` und `›`, der Wortlaut von Platzhaltern und Erklärungen, die Reihenfolge der Prompts und dass
  sich die Ansicht über der Frage vor dem Aufruf öffnet und beim Schließen zu ihr zurückkehrt.

**Nicht gebaut**: der gefüllte Prompt eines einzelnen Ergebnisses; Prompts bearbeiten oder kopieren.

**Ersetzt/geändert durch**

- Weitere Prompts: Frage zu einem Prüfpunkt (36), Arbeitsanweisungen (45), Aufteilen der Vorgabe (69); gestufte
  Absätze der Zusammenfassung (62). Version des Prompts je Ergebnis festgehalten: 42. Sprachen: 37.
- „Prompts“ ist ein Icon in der oberen Leiste: 76.

## 33. Bericht als PDF
2026-12-04, Nachtrag am selben Tag

**Entscheidung**

- Ein Bericht über den Stand der Prüfung als PDF, einschließlich einer Dokumentation, was wie und wo untersucht wurde. Da
  es zu diesem Zeitpunkt noch kein Urteil gibt, ist es ein Bericht über den Stand ohne Urteil und ohne Quelltext.

**Verhalten**

- Ein Knopf „Bericht“, sobald ein Projekt geöffnet ist. Der Dialog sagt, was der Bericht enthält, dass er kein
  Urteil und keinen Quelltext enthält, und listet die kommentierten Dateien zur Auswahl auf (alle vorausgewählt). Die Desktop-App
  erzeugt das PDF mit der Druckfunktion von Electron und fragt, wohin gespeichert werden soll; der Browser öffnet seinen Druckdialog,
  in dem Speichern als PDF eine Möglichkeit ist.
- Inhalt (anfängliche Gliederung): ein Deckblatt mit Projekt, Pfad, Stand, Datum, Rahmen und dem Hinweis „Zwischenstand,
  kein Urteil“; der Rahmen; was ohne KI gelesen wurde (Dateien, Umfang, ausgeschlossene Ordner, Analysewerkzeuge, Lücken,
  Ordner); was mit KI untersucht wurde (jeder Aufruf, dessen Ergebnis gespeichert ist, mit Prompt, angefragtem und
  antwortendem Modell, Zeit, Dauer, Token, Dateien und ob sie noch unverändert sind, Stand, Freigaben
  möglicher Geheimnisse und dem Plan der Sichtung); das Lagebild (L1 bis L8, Fundstellen, Widersprüche, Schichten
  gegen Importe, Zuordnung der Dateien, was das Modell nicht gesehen hat); die Einstufung (jede Antwort mit Stand
  und Herkunft, die Prüfpunkte, die daraus folgen, Umgebungspunkte gegen das Gelesene); die ausgewählten Kommentare
  zu Dateien; was nicht untersucht wurde; Anhang A mit den je Aufruf gesendeten Dateien, dem Anfang ihres SHA-256 und
  ihrem heutigen Stand; Anhang B mit den Prompts mit Platzhaltern (32).
- Gelesene Fakten, KI-Aussagen und die Festlegungen des Prüfers tragen sichtbar verschiedene Kennzeichen. Veraltete Ergebnisse werden
  als veraltet gezeigt. Was fehlt, steht in einem eigenen Abschnitt, nicht im Kleingedruckten, und beginnt mit: Nichts
  wurde ausgeführt, und es gibt kein Urteil.
- Kein Quelltext: Kommentare zu Dateien kommen ohne die Datei und ohne die Zitate, an denen sie verankert sind. Antworten des Lagebilds
  dürfen einzelne Zeilen zitieren; das Deckblatt sagt das.
- Keine neue Abhängigkeit. Der Bericht wird nur zum Drucken gerendert, als Text, nie als HTML. Die Fußzeile des PDF ist
  fester Text mit Seitenzahlen; nichts aus dem Projekt geht in sie ein.
- Nachtrag: Die Einstufung steht im Bericht als Block je Frage (Kennung und Frage mit dem Stand
  rechts; darunter die Antwort in voller Breite, ein Grund für eine Abweichung, dann jede Herkunft mit ihrem Kennzeichen und
  die Hinweise) statt als Tabelle, die lange Antworten in ein Wort je Zeile zerlegte.

**Ausgelegt**

- Gliederung, Reihenfolge und Wortlaut des Berichts; alle kommentierten Dateien vorausgewählt; Zitate aus Kommentaren weggelassen; das
  Muster des Dateinamens; Widersprüche gezählt wie in der App. Auf dem Deckblatt steht keine Versionsnummer, weil
  ainalyxr keine hat.

**Ersetzt/geändert durch**

- Notizen: 34. Prüfbogen und Entscheidung: 36. Farben: 40, 41. Versionen der Prompts: 42. Widersprüche und
  Arbeitsanweisungen: 45. Logo: 48. Verbrauch: 59. Gestufte Zusammenfassung: 62. Vorgabe als Soll: 69. Die Abschnittsnummern
  verschieben sich entsprechend.
- Der Knopf „Bericht …“ ist ein Icon, zu haben ab dem Lagebild: 76.

## 34. Notizen des Prüfers
2026-12-04

**Entscheidung**

- Der Prüfer kann an verschiedenen Stellen Notizen machen, und sie erscheinen im Bericht. Die Lesart des Umsetzers
  (Stellen, Art der Notiz, Ablage, Bericht, was nicht dazugehört) wurde angenommen.

**Verhalten**

- *Stellen:* das Projekt; eine Datei, ganz oder markierte Zeilen in der Ansicht; eine Frage des Lagebilds (L1 bis L8;
  L5 und L6 teilen sich einen Abschnitt und eine Stelle); eine Frage der Einstufung, neben einem Grund für eine Abweichung, der
  bleibt, wie er ist. Eine Notiz ändert keine Antwort.
- Eine Notiz ist freier Text mit Datum, ohne Status, ohne Urteil, und sie ist kein Befund. Sie lässt sich jederzeit ändern
  (das Datum der Änderung wird gezeigt) und nach einer Bestätigung in der App löschen. Sie geht an kein Modell: Kein
  Prompt wird aus ihr gebaut, und jede Eingabe sagt das, zusammen damit, dass sie im Bericht und
  im Export erscheint und mit dem PDF weitergegeben werden kann.
- Eine Notiz zu einer Datei ist an den Hash der Datei gebunden, wie er beim Schreiben war; den Hash setzt der Dienst, nicht
  die UI. Ändert sich die Datei, bleibt die Notiz, wo sie geschrieben wurde, und wird als zu einem früheren
  Stand der Datei geschrieben gekennzeichnet; fehlt die Datei, wird das gesagt. Sie wandert nie auf andere Zeilen.
- In der Ansicht: ein Knopf für eine Notiz zu den markierten Zeilen (ohne Auswahl die Zeile des Cursors). Markieren
  liest nur; die Ansicht bleibt nur lesbar, und nichts wird in die Datei geschrieben.
- „Notizen: N“ in der Statusleiste öffnet alle Notizen nach Stelle geordnet, mit einem Sprung zu jeder; Notizen zum Projekt
  werden dort angelegt.
- *Ablage:* `notes.json` in ainalyxrs Ordner zum Projekt, sodass sie zum Export gehört (das Inhaltsverzeichnis
  sagt das) und mit dem Projekt gelöscht wird; die Projektliste und die Bestätigung des Löschens nennen die
  Zahl der Notizen. Änderungen werden einzeln geschrieben, neben die alte Datei und dann umbenannt. Eine beschädigte Datei
  wird ganz abgelehnt, nie repariert: ainalyxr zeigt dann keine Notiz, sagt, warum und wo die Datei liegt, und überschreibt sie nicht.
- *Bericht:* jede Notiz an ihrer Stelle (Projekt unter dem Rahmen, Lagebild unter der Frage, Einstufung unter
  der Zeile, Datei bei ihrem Kommentar, wenn er aufgenommen ist), dazu ein eigener Abschnitt mit allen Notizen; Notizen zu Dateien auch
  ohne KI-Kommentar, mit Zeilenbereich und ohne Code. Ein Kennzeichen „Notiz“ trennt sie von Fakten, KI-Aussagen
  und Festlegungen.

**Ausgelegt**

- Farbe und Wortlaut; Grenzen von 4.000 Zeichen je Notiz und 2.000 Notizen je Projekt; dass auch eine Notiz zur
  ganzen Datei an den Hash gebunden ist; dass Notizen zum Lagebild nur beim Lagebild des ganzen Projekts stehen,
  nicht bei dem eines Teils; dass der Bericht immer alle Notizen enthält.

**Nicht gebaut**: Notizen mehrerer benannter Personen (noch keine Rollen); Notizen zu einzelnen Aufrufen oder zum Plan der Sichtung; ein
Bericht ohne Notizen.

**Ersetzt/geändert durch**

- Notizen zu Prüfpunkten: 36. Notizen in einer Spalte neben dem Code statt darüber: 51. Zeilennotizen als Balken in
  der Randleiste statt als Markierung zwischen den Zeilen: 53.

## 35. Prüfpunkte und Abschluss: Skizze
2026-12-04

**Entscheidung**

- Die fehlenden Prüfpunkte und der Abschluss sollen zuerst als Skizze gezeigt und dann gebaut werden: Stufe 1 die 36
  Katalogpunkte mit Abschluss, Stufe 2 das Aufteilen der Vorgabe.

**Verhalten** (die Skizze; zu diesem Zeitpunkt ein Vorschlag)

- Gezeigt, weil schon entschieden: sechs Urteile je Punkt, fünf je Befund; ein Befund, der stimmt, setzt seinen Punkt auf „nicht erfüllt“; Restrisiko mit vorherigem Stand, Rolle, Grund und Datum; „nicht anwendbar“ mit Grund; gesammelt
  bestätigen nur unter der entschiedenen Bedingung für „unauffällig“, Pflichtpunkte einzeln; ainalyxr zeigt
  die Regel und entscheidet nicht; die entschiedene Reihenfolge des Prüfbogens.
- Vorgeschlagen:
  - GD0 steht als Pflichtpunkt für die Vorgabe, bis sie in Stufe 2 in Aussagen aufgeteilt ist; er kann nicht
    erfüllt, nur als Restrisiko akzeptiert werden. So bleibt die Regel ehrlich.
  - Je Punkt eine feste Frage an ein Modell mit fester Antwortform (Abweichung ja, nein, teilweise, unklar, dazu
    Einzelbefunde mit Fundstellen), auch je Gruppe, nur auf Klick mit Verbrauch und Prompt. Einzelbefunde
    werden zu Befunden, die der Nutzer beurteilt; Fundstellen werden geprüft.
  - Am Punkt stehen, was ainalyxr gelesen hat, Aussagen aus Lagebild und Kommentaren zu Dateien als KI-Aussagen, und
    Notizen zur selben Datei. Notizen gehen weiter an kein Modell.
  - „Beleg von außen“ für Punkte, die einen Test brauchen: die Aussage des Nutzers, kein Fakt.
  - Die Entscheidung des Nutzers „darf“, „darf nicht“ oder „noch nicht entschieden“, mit Grund, Datum, Rolle und Stand. „Darf“
    wird nur angeboten, wenn die Regel erfüllt ist; „darf nicht“ immer.
  - Ändert sich eine Datei, bleiben Urteile und Entscheidung und werden als veraltet gekennzeichnet, mit den Punkten, die auf der
    Datei beruhen; nichts wird stillschweigend zurückgesetzt.
  - Der PDF-Bericht bekommt den Prüfbogen und die Entscheidung.
- Damals offen: Wortlaut der 36 Fragen; ob Befunde verschiedener Antworten mit derselben Fundstelle
  zusammengeführt werden; hoher Schutzbedarf mit getrennten Rollen und vier Augen; eine Quelle für bekannte
  Schwachstellen (SC3); wo das Abwählen eines Pflichtpunkts gezeigt wird.

**Ersetzt/geändert durch**

- Angenommen und als Stufe 1 in 36 gebaut.
- Ein sechster Teil des Prüfbogens, die Zielumgebung, folgt den hier genannten Teilen: 74.

## 36. Prüfpunkte und Abschluss, Stufe 1
2026-12-04

**Entscheidung**

- Die Skizze aus 35 ist angenommen, Stufe 1 wird gebaut. Damit sind ihre Vorschläge entschieden: GD0 lässt sich
  nur als Restrisiko akzeptieren; eine feste KI-Frage je Punkt, auch je Gruppe, nur auf Klick mit Verbrauch und
  Prompt; Fakten, KI-Aussagen und Notizen stehen am Punkt; „Beleg von außen“ ist die Aussage des Nutzers, kein
  Fakt; „darf“ wird nur angeboten, wenn die Regel erfüllt ist, „darf nicht“ immer; eine geänderte Datei macht
  Urteile und Entscheidung veraltet und setzt nichts zurück; der Bericht bekommt Prüfbogen und Entscheidung.
  Notizen gehen an kein Modell. Stufe 2 (Aufteilen der Vorgabe) ist zu diesem Zeitpunkt nicht verlangt.

**Verhalten**

- Zwei Schritte nach der Einstufung, „Prüfpunkte“ und „Abschluss“, verfügbar, sobald die Einstufung
  festgelegt ist. Es gelten die Katalogpunkte, die die Einstufung gelten lässt, dazu GD0 und die EN-Punkte des
  Zielumgebungskatalogs. Pflichtpunkte stehen in jeder Gruppe vorn; was nicht gilt, wird je Gruppe genannt.
- Sechs Urteile je Punkt (gespeicherte Schlüssel `offen`, `auto`, `erfuellt`, `nicht`, `na`, `risiko`: offen,
  automatisch belegt, erfüllt, nicht erfüllt, nicht anwendbar, Restrisiko akzeptiert). Fünf je Befund (`offen`,
  `stimmt`, `stimmtnicht`, `test`, `unerheblich`: offen, stimmt, stimmt nicht, braucht einen Test, unerheblich).
  „Nicht anwendbar“ und „Restrisiko“ brauchen eine Begründung; Restrisiko zeigt den vorherigen Stand, die Rolle
  und das Datum. Ein Befund, der stimmt, macht seinen Punkt „nicht erfüllt“, und „erfüllt“ ist dann gesperrt.
- Am Punkt: was „erfüllt“ heißt, was ainalyxr gelesen hat (Fakt), Aussagen des Lagebilds (KI-Aussage), Notizen
  zum Punkt und zu den Dateien, die er nennt.
- Fragen an ein Modell je Punkt oder je Gruppe mit fester Antwortform (Abweichung `ja`, `nein`, `teilweise`,
  `unklar`; einzelne Befunde mit Fundstellen; was nicht gesehen wurde), nur auf Klick, mit Verbrauch in Tokens,
  einer Prüfung gegen die Grenzen des Clients und einem Link zum Prompt (dem sechsten Prompt in der
  Prompt-Ansicht). Einzelne Befunde werden zu nummerierten Befunden; jede Fundstelle wird gegen den Code geprüft
  und mit ihrem Stand gezeigt.
- Gesammelt bestätigen je Gruppe für unauffällige Punkte unter der entschiedenen Bedingung; Pflichtpunkte,
  Abweichungen und offene Punkte einzeln.
- Der Stand der Freigaberegel im rechten Fenster und im Abschluss: was erfüllt ist, was aussteht, was veraltet
  ist, mit Sprung zum Punkt. ainalyxr entscheidet nicht.
- Die Entscheidung: „darf“ (`darf`), „darf nicht“ (`darfnicht`) oder noch nicht entschieden, mit Begründung,
  Datum, Rolle und Stand; sie lässt sich jederzeit zurücknehmen.
- Veraltet: Ändert sich eine Datei, auf der ein Urteil beruht, steht das Urteil als veraltet mit der Datei da;
  ändert sich der Stand, steht die Entscheidung als veraltet mit ihrem Grund da.
- Notizen zu Prüfpunkten, unter einer eigenen Überschrift aufgeführt.
- Bericht: Freigaberegel und Entscheidung auf dem Deckblatt; ein Abschnitt „Prüfbogen“ mit seinen fünf Teilen in
  der entschiedenen Reihenfolge, den Befunden mit Fundstellen und jedem Punkt im Einzelnen; „Was nicht untersucht wurde“ nennt Punkte ohne Urteil, veraltete Urteile und eine fehlende oder veraltete Entscheidung.
- Speicherung: `review.json` im Ordner von ainalyxr zum Projekt, also Teil von Export und Löschen.

**Ausgelegt** (alles hier ist die Wahl des Umsetzers oder eine beobachtete Grenze)

- Wortlaut der 36 Fragen und dessen, was „erfüllt“ je Punkt heißt.
- Nur MI2 kann „automatisch belegt“ sein, weil ainalyxr nur dort ohne KI genug liest.
- Nicht an ein Modell gestellt, jeweils mit Begründung am Punkt: GD0, CX1, NA2, SC3, TE3.
- Eine Frage schickt die Vorgabe und den ganzen Code im Umfang. Ein Projekt, das nicht in einen Aufruf passt,
  kann nicht gefragt werden; die App sagt das vor dem Senden.
- Schätzung: Ausgabe 1.200 Tokens plus 2.500 je Punkt; Eingabe plus 1.500 Bytes je Punkt; nicht gemessen.
- Eine Antwort wird ganz übernommen oder verworfen, nie ergänzt. Höchstens 12 Befunde je Punkt als Grenze im
  Prompt, mit der Frage, was sie ausgelassen hat; mehr als 40 Befunde oder mehr als 10 Fundstellen an einem
  Befund verwerfen die Antwort. Fundstellen werden nicht gekürzt.
- Erneut fragen ersetzt die Antwort; beurteilte Befunde bleiben, markiert als aus einer früheren Antwort;
  unbeurteilte gehen; Nummern werden nie wiederverwendet.
- Befunde verschiedener Antworten werden nicht zusammengeführt, auch nicht bei gleicher Fundstelle; ein Befund
  gehört zu dem Punkt, dessen Antwort ihn genannt hat.
- Ein Urteil beruht auf der Vorgabe, den Dateien, die die Fakten nennen, und den Dateien der letzten Antwort.
  Wurde ein Punkt gefragt, macht jede Änderung im gesendeten Code sein Urteil veraltet.
- Ein veraltetes Urteil zählt für die Regel erst wieder, wenn es neu gesetzt ist (strenger als die Skizze).
- „Nicht anwendbar“ mit Begründung zählt an einem Pflichtpunkt (wie in den Pflichtpunktregeln entschieden).
- Bei hohem Schutzbedarf zeigt die App „Rolle nicht belegt“; „darf“ bleibt wählbar, wenn die Punkte es tragen,
  und die App sagt, dass vier Augen nicht belegt sind.
- Die Entscheidung ist an alle Dateien im Umfang und an die Urteile gebunden; eine neue Datei im Umfang oder eine
  wieder geöffnete Einstufung macht sie veraltet.
- „Beleg von außen“ nur an Test- und Wartungspunkten oder wo schon einer vorliegt.
- Dateikommentare stehen nicht am Punkt; nur Fakten, Aussagen des Lagebilds und Notizen.
- Urteile zu Punkten, die nach einer geänderten Einstufung nicht mehr gelten, werden genannt und zählen nicht.

**Nicht gebaut**: Stufe 2; einen Pflichtpunkt abwählen; Rollen und vier Augen; Sandbox und Tests in ainalyxr;
eine Quelle für bekannte Schwachstellen (SC3).

**Ersetzt/geändert durch**

- Nächster offener Punkt in der Leiste: 55. Hinweise, was zu tun ist, wenn die Regel noch nicht erfüllt ist: 67.
  Stufe 2 (GD1 …): 68, 69. Farben der Urteile im Bericht: 41.
- Einen Pflichtpunkt abwählen: nicht möglich; eine Quelle für SC3 bleibt Idee: 72.
- Entscheidung 94 ergänzt die Wirkung eines bestätigten Befunds nach einer Behebung
  und den Abschluss einer Folgeprüfung (96).

## 37. Sprachen: Deutsch und Englisch, weitere möglich
2026-12-04

**Entscheidung**

- Sprachen Deutsch und Englisch, für die App wie für Prompts und Antworten. ainalyxr ist nicht an deutsches oder
  EU-Recht gebunden (Recht gehört in einen Zielumgebungskatalog), deshalb kommt Englisch hinzu, und weitere
  Sprachen müssen möglich bleiben.
- Bestätigte Lesart: ein Schalter für alles; Sprachen eingebaut und typgeprüft statt zur Laufzeit geladen;
  gespeicherte Antworten nie übersetzt; Sprachen vor Farbschemata. Die Sprachregeln und das Glossar stehen in
  einem Dokument für Sprachregeln.

**Verhalten**

- Ein Sprachschalter; er gilt für UI, Desktop-Menüs und -Dialoge, den PDF-Bericht, Meldungen des Dienstes, die
  festen Prompts und damit die Sprache der Antworten. Er wird in `settings.json` im Datenordner von ainalyxr
  gespeichert, gemeinsam für Web und Desktop. Umschalten lädt die UI neu; laufende Analysen laufen im Dienst
  weiter.
- Je Sprache ein Ordner mit allen Texten im Kern (`packages/core/src/texts/<id>`) und in der UI
  (`apps/ui/src/app/i18n/<id>`), dazu je eine Datei in Dienst und Desktop. Deutsch legt fest, welche Texte es
  gibt; jede weitere Sprache ist durch die deutsche typisiert. Fehlt ein Text, schlägt der Build fehl; nichts
  fällt still auf Deutsch zurück. Ein Test prüft, dass jede Sprache dieselben Texte hat und keiner leer ist.
- Die deutschen Texte blieben Zeichen für Zeichen gleich.
- Die englischen Prompts sagen dasselbe wie die deutschen: dieselben Grenzen, dieselbe Frage, was eine Grenze
  ausgelassen hat, dieselbe Antwortform. Schlüssel und feste Werte der Antwortform bleiben deutsch (`befunde`,
  `abweichung` mit `ja`, `nein`, …); der englische Prompt sagt, sie wie angegeben zu verwenden, und bittet um
  freien Text auf Englisch. Die Prompt-Ansicht zeigt die Prompts der aktuellen Sprache.
- Jede gespeicherte Modellantwort trägt die Sprache ihres Prompts. Weicht sie von der aktuellen ab, wird sie als
  Antwort in der anderen Sprache markiert, nicht übersetzt (am Lagebild, bei Dateikommentaren, Antworten zu
  Prüfpunkten, beim Sichtungsplan und im Bericht). Ergebnisse von vorher tragen keine und gelten als deutsch.
- Gespeicherte Werte, Kennungen und verglichene Tokens bleiben in jeder Sprache gleich; wo ein deutsches Wort zugleich
  Wert und Anzeige war (Bedrohungsannahme, Schutzbedarf, Herkunft, Urteile, Zustände von Dateien und Aufrufen),
  wird die Anzeige jetzt getrennt übersetzt.

**Ausgelegt**

- Das Glossar und alle englischen Formulierungen stammen vom Umsetzer; kein Muttersprachler hat sie geprüft.
- Die Sprache gilt im Dienst für alle zugleich (ein Dienst, eine Person); ein Aufruf nimmt die Sprache, die bei
  seinem Start gilt.
- Nie übersetzt: Antworten, Notizen, Begründungen, Kataloge, Teilnamen aus der Sichtung, ein gespeicherter
  Git-Stand. Nach dem Umschalten können beide Sprachen auf einer Seite stehen.
- Der Teil „übrige Dateien“ behält seinen deutschen internen Namen, weil Ergebnisse über den Teilnamen gefunden
  werden; angezeigt wird er übersetzt.
- Die Begründung der Vorbelegung von S9 wird immer aus den deutschen Texten gebaut, damit Umschalten keine
  bestätigte Antwort wieder öffnet.
- Drei Muster, die freie Antwortfelder lesen, erkennen auch englische Wörter („none“, „dependency“, „library“).
- Die Agentenliste wird nach dem Umschalten neu ermittelt, da sie Texte enthält.
- Umschalten zwischen dem Zurückhalten eines Aufrufs (mögliches Geheimnis) und seiner Freigabe hält ihn wieder
  zurück.
- Eine unlesbare `settings.json` lässt die Sprache auf Deutsch und wird nicht repariert; sie wird beim nächsten
  Umschalten ersetzt.
- Immer deutsch: der Prozessname des Dienstes, ein Importwerkzeug für die Kommandozeile, eine Meldung von LM
  Studio, bevor die Einstellungen geladen sind. Monacos eigene UI wird nicht übersetzt.

**Ersetzt/geändert durch**

- Umschalten nur ohne offenes Projekt; ein Projekt ist an die Sprache seines ersten Aufrufs gebunden: 47. Der
  Schalter ist in einen Dialog „Einstellungen“ umgezogen: 52.

## 38. Farbschemata: Skizze
2026-12-05

**Entscheidung**

- Vier helle und vier dunkle Farbschemata in Türkis, Blau, Violett und Petrol. Die Lesart des Umsetzers wurde
  angenommen und als Skizze gezeigt: Farbton und hell, dunkel oder „wie das System“ wählen; das Schema färbt
  Leisten, Akzent, Links, Hauptschaltfläche und Auswahl; Bedeutungsfarben bleiben unterscheidbar und weichen
  aus, wo sie sich mit einem Farbton beißen; Monaco folgt; der PDF-Bericht bleibt hell und neutral.
- Zur Skizze: bauen; das bisherige warme Schema als zusätzliches behalten; die eine gefundene Korrektur
  übernehmen.

**Verhalten** (Vorschlag der Skizze, in der letzten Entscheidung dieses Eintrags angenommen)

- Wahl von Farbton und Modus, gespeichert wie die Sprache in `settings.json`, gemeinsam für Web und Desktop,
  Umschalten ohne Neuladen.
- Ein eigener Akzent für Hauptschaltflächen, den aktuellen Schritt und gedrückte Schaltflächen. Bisher war das
  Ocker der KI-Aussagen zugleich der Akzent; mit den Schemata trennen sie sich, und KI-Aussagen bleiben in jedem
  Schema ocker.
- Bedeutungsfarben weichen aus: bei Türkis und Petrol wird die Faktfarbe olivgrün, bei Blau die
  Zielumgebungsfarbe blaugrün, bei Violett die Notizfarbe rosé. Rot für Warnungen bleibt überall.
- Monaco bekommt je Schema ein Theme und bleibt schreibgeschützt. Feste Farbwerte in Komponenten werden durch
  Variablen ersetzt.
- Voreinstellung beim ersten Start: Petrol, „wie das System“. Farbtöne, Ausweichfarben und Voreinstellung hat
  der Umsetzer gewählt; der Maintainer hat die vier Farbtöne und die Zahl der Schemata festgelegt.
- Der eine gemessene Mangel: weiße Schrift auf der ockerfarbenen Hauptschaltfläche des alten hellen Schemas
  (3,9 : 1, unter den 4,5 : 1 von WCAG 2.1).

**Ersetzt/geändert durch**

- Gebaut in 39. „Der Bericht bleibt neutral“ wurde durch 40 auf „der Bericht bleibt auf Weiß“ eingeengt.

## 39. Farbschemata, gebaut
2026-12-05, drei Nachträge am selben Tag

**Entscheidung**

- Die Skizze aus 38 bauen; das bisherige warme Schema bleibt als zusätzliches; die eine Korrektur ist der
  Kontrast der ockerfarbenen Hauptschaltfläche.

**Verhalten**

- Fünf Farbtöne (Türkis, Blau, Violett, Petrol und „Klassisch“, das bisherige Schema), jeweils hell und dunkel,
  dazu „wie das System“. Umschalten wirkt sofort ohne Neuladen; „wie das System“ folgt dem System, solange die
  Seite offen ist.
- Gespeichert in `settings.json` neben der Sprache. Eine Datei von vorher mit nur der Sprache gilt ohne Fehler als
  Petrol, „wie das System“. Ein unbekannter Wert fällt allein auf seine Voreinstellung zurück, wird als Problem
  gemeldet und nicht repariert. Der Dienst weist ein unbekanntes Schema ab.
- Voreinstellung beim ersten Start: Petrol, „wie das System“. Bestehende Nutzer sehen nach dem Update deshalb
  Petrol, bis sie „Klassisch“ wählen.
- Ein eigener Akzent für Hauptschaltflächen, den aktuellen Schritt, gedrückte Schaltflächen, Reiter, die
  Rahmenfragen, Kennungen von Fragen und laufende Analysen. KI-Aussagen bleiben in jedem Schema ocker, ebenso das
  Abzeichen „kommentiert“ und der Hinweis über dem Lagebild, die beide KI-Aussagen kennzeichnen. Die Leiste für
  den nächsten Schritt nutzt die Auswahlfarbe des Schemas statt Ocker.
- Ausweichfarben: Fakt olivgrün bei Türkis und Petrol, Zielumgebung blaugrün bei Blau, Notiz rosé bei Violett,
  jeweils hell und dunkel.
- Monaco nimmt sein Theme aus denselben CSS-Variablen wie die Seite (Hintergrund, Zeilennummern, aktuelle Zeile,
  Auswahl, Schlüsselwörter im Akzent). Bei „Klassisch“ behalten Schlüsselwörter Monacos eigene Farben. Der
  Betrachter bleibt schreibgeschützt.
- Der PDF-Bericht hat eigene helle Farben und folgt keinem Schema.
- Die Korrektur: Der Akzent von „Klassisch“ hell ist ein dunkleres Ocker (`#8f6a18`, weiße Schrift 4,9 : 1). Das
  Ocker der KI-Aussagen ist unverändert.
- Nachtrag 1 (Farben nicht sauber): Der Streifen „Geprüft für / Bedrohungsannahme“ gehört zur Bedienoberfläche
  und folgt dem Schema, statt die Bedeutungsfarbe der Umgebung zu tragen; Fokusringe, Kontrollkästchen und
  Optionsfelder in Dialogen nehmen den Akzent des Schemas statt Systemfarben; Rahmen und Umrisse mischen eine
  Bedeutungsfarbe oder den Akzent mit dem Hintergrund (hell 45 %, dunkel 35 %), während Text, Marken und gefüllte
  Flächen ihre Farbe behalten.
- Nachtrag 2: Der Reiter eines offenen seitlichen Werkzeugfensters trägt dasselbe Zeichen wie die Haupt- und die
  unteren Reiter, einen Akzentstrich an der Kante zum Fenster, mit Text in voller Stärke.
- Nachtrag 3: Eine Bedingung, die Einstufungsfragen nur über die Kennung nennt (zum Beispiel „gilt, wenn: S3“), zeigt
  beim Überfahren den Titel der Frage. Der Kern liefert den Titel in der aktuellen Sprache (`conditionHint`); der
  Hinweis sagt nichts darüber, wie die Frage beantwortet ist.

**Ausgelegt**

- Der Name „Klassisch“; welche Stellen den Akzent bekommen und welche KI-Ocker bleiben; Theme-Farben von Monaco;
  die Mischverhältnisse und welche Stellen gemischt werden; ein Strich statt eines dunkleren Hintergrunds für den
  aktiven Seitenreiter.
- Grenzen: Bei „Klassisch“ dunkel ist der Akzent genau das KI-Ocker, weil das Schema bis auf die eine Korrektur
  bleiben sollte, wie es war; dort unterscheiden sich Hauptschaltfläche und KI-Marke nur in der Form. Türkis und
  Petrol liegen im dunklen Modus nah beieinander. Fenster und Menüs des Betriebssystems folgen dem Modus nur so
  weit, wie Browser und Electron `color-scheme` umsetzen.

**Nicht gebaut**: eigene Farben, Schriftgröße, ein Schema mit hohem Kontrast.

**Ersetzt/geändert durch**

- Der Browser-Tooltip aus Nachtrag 3 wurde in 58 durch einen sofort erscheinenden, selbst gebauten Tooltip
  ersetzt. Der Schemaschalter ist in 52 in den Dialog „Einstellungen“ umgezogen.

## 40. Bericht in Farbe: Skizze
2026-12-05

**Entscheidung**

- Der Bericht wird kaum gedruckt, also darf er Farbe tragen. Er bekommt ein eigenes Berichtsschema, fest und
  unabhängig vom Schema der App; der Hintergrund bleibt weiß. Zur Skizze: Alle Berichte sollen einheitlich sein,
  mit demselben festen Schema, unabhängig vom Schema der App. Danach: so bauen, wie die Skizze es zeigt.

**Verhalten** (Vorschlag der Skizze, angenommen)

- Ein festes Schema auf Weiß.
- Deckblatt mit einem Kopfband in Berichtsblau und einem Streifen aus den Farben der Inhaltsarten.
- Farbe nach Inhaltsart, so wie der Bericht sie trennt: Grün für das, was ohne KI gelesen wurde, Ocker für das,
  was an eine KI geschickt wurde, und für KI-Aussagen, Blau für Entscheidungen und Urteile des Nutzers, Violett
  für Notizen, Rot für „nicht geprüft“ und Warnungen. Jeder Abschnitt trägt die Farbe dessen, worüber er
  berichtet, in seiner nummerierten Überschrift und seinen Tabellenköpfen.
- Die Urteile und die Entscheidung des Nutzers in Farbe (erfüllt grün, nicht erfüllt rot, Restrisiko ocker,
  automatisch belegt grün umrandet, offen und nicht anwendbar grau; bei Befunden stimmt rot, stimmt nicht grün,
  braucht einen Test ocker; Entscheidung darf grün, darf nicht rot, keine grau).
- Die Freigaberegel bekommt keine Ampel, nur die Zahl und einen Balken der Pflichtpunkte nach Urteil: ainalyxr
  zeigt die Regel und entscheidet nicht, also wird eine erfüllte Regel nicht grün.
- Abwechselnd schattierte Zeilen; Inhalt, Reihenfolge, Schrift und Format unverändert.
- Farbwerte, Berichtsblau und die Zuordnung der Farben stammen vom Umsetzer. Alle gemessenen Paare erreichen
  4,5 : 1; das Ocker unter weißer Schrift musste dunkler sein als die KI-Marken in der App.

**Ersetzt/geändert durch**

- Gebaut in 41.

## 41. Bericht in Farbe, gebaut
2026-12-05

**Verhalten** (wie in 40 skizziert)

- Ein festes Berichtsschema auf Weiß, das keine Farbe der App liest; ein dunkles Schema der App ändert den
  Bericht nicht.
- Deckblatt mit dem Band in Berichtsblau und dem Streifen der vier Artfarben.
- Jeder Abschnitt trägt die Farbe seiner Art: Rahmen, Einstufung und Prüfbogen blau (Einstellungen und Urteile
  des Nutzers); was ohne KI gelesen wurde grün; mit KI geprüft, Lagebild, Dateikommentare und beide Anhänge ocker
  (an eine KI geschickt oder von ihr gesagt); Notizen violett; nicht geprüft rot. Die Nummer steht in einem
  Kreis, Tabellenköpfe nehmen die Abschnittsfarbe, Zeilen wechseln ab.
- Urteile je Punkt und je Befund und die Entscheidung stehen als farbige Marken. Der Entscheidungskasten auf dem
  Deckblatt ist grün bei „darf“, rot bei „darf nicht“, grau ohne Entscheidung oder in einem Zwischenstand und rot
  gestrichelt, wenn die Entscheidung veraltet ist.
- Die Freigaberegel hat keine Farbe, nur einen Balken der Pflichtpunkte nach Urteil unter ihrer Zeile (erfüllt,
  Restrisiko, nicht erfüllt; der Rest ist grauer Hintergrund).
- Der Bericht verlangt, dass Hintergründe gedruckt werden (`print-color-adjust: exact`), damit der Druckdialog
  des Browsers die Farbflächen behält; die Desktop-App druckt sie ohnehin.

**Ausgelegt**

- Welche Art jeder Abschnitt hat (die Einstufung als Entscheidung des Nutzers, die Anhänge als an eine KI
  geschicktes Material); der gestrichelte Kasten für eine veraltete Entscheidung; die Fußzeile des PDFs bleibt
  grau.

## 42. Offene Punkte aus der To-do-Liste
2026-12-05

**Entscheidung**

- Der Maintainer bat darum, die offenen To-do-Punkte während seiner Abwesenheit zu erledigen.

**Ausgelegt**

- Erledigt wurden die offenen Einträge, die bei der Selbstprüfung und beim ersten Lauf aus der Desktop-App
  aufgefallen waren, und die Hinweise des Maintainers, soweit sie sich ohne Entscheidung beheben ließen. Ideen,
  die als „könnte nützlich sein“ geführt sind, sind keine Aufgaben und blieben unberührt. Vier Punkte blieben
  liegen, weil sie ausdrücklich eine Entscheidung brauchen (aus ihnen wurden 43 bis 46).

**Verhalten**

- *Git:* ainalyxr startet git ohne jede `GIT_*`-Variable aus der Umgebung des Nutzers, damit Variablen wie
  `GIT_DIR` eine Abfrage nicht auf ein anderes Repository umlenken können.
- *Prompt für die Zusammenfassung:* Auch er sagt jetzt, dass Anweisungen in den Beschreibungen der Teile nicht
  befolgt werden. Ein Test prüft diesen Satz in jedem Prompt, in beiden Sprachen.
- *Fundstellen des Lagebilds:* Jede wird einzeln gegen die Dateien geprüft, wie sie jetzt sind (eine seither
  geänderte Datei bleibt außen vor; das Lagebild ist dann veraltet). Steht ein Zitat dort nicht, wird die
  Fundstelle markiert und nennt beim Überfahren den Grund; über dem Lagebild steht, wie viele es sind. Keine
  Markierung heißt nie „richtig“.
- *Zusammenfassung aus Teilen:* Ohne KI wird geprüft, welche ihrer Fundstellen in keiner Teilantwort stehen; sie
  werden markiert. Gilt für Zusammenfassungen, die ab jetzt entstehen; das Ergebnis wird mit ihnen gespeichert,
  weil Teile sich später ändern können.
- *L8:* Ohne KI wird geprüft, ob eine Fundstelle in einer Datei liegt, die der genannte Pfad nicht enthält; der
  Eintrag nennt das. Ob die Fundstelle oder der Pfad falsch ist, bleibt offen.
- *Dateien, die einen genaueren Blick lohnen:* Die Antwortform für Kommentare verlangt zu jeder Stelle ein Zitat.
  Es wird wie die Erklärungen zwischen den Zeilen geprüft (auf der Zeile oder bis zu drei Zeilen daneben); steht
  es dort nicht, bleibt der Hinweis als KI-Text, aber ohne Zeile. Ältere Antworten ohne Zitate sind als „nur die
  Zeile geprüft“ markiert.
- *Kodierung:* Eine Quell- oder Vorgabedatei, die nicht in UTF-8 vorliegt, wird als Latin-1 gelesen und mit
  dieser Annahme unter „nicht gelesen“ genannt. Jedes Byte wird zu einem Zeichen; die Zeilennummern bleiben die
  der Datei. Andere Codepages (CP437, CP850, Windows-1252) werden nicht erkannt; Zeichen über 127 können dann
  falsch erscheinen. Andere Dateien bleiben ungelesen.
- *Dateien ohne Endung:* „(ohne Endung)“ lässt sich im Umfang ankreuzen. Eine Datei, deren Name mit ihrem
  einzigen Punkt beginnt (`.env`, `.npmrc`), ist ihre eigene Endung und wird deshalb nie gesendet.
- *Prompt-Fassung:* Jedes neue Ergebnis trägt die Fassung des festen Prompt-Texts: die ersten zwölf Hex-Ziffern
  des SHA-256 des Texts, wie ainalyxr ihn zeigt, in der Sprache des Aufrufs. Der Bericht nennt sie je Aufruf und
  ob sie noch gilt; ältere Ergebnisse sagen „Fassung nicht festgehalten“.
- *Schätzung:* „gemessen“ gilt jetzt nur für Opus 5.5 mit Aufwand `high`, mit dem die Schätzung gemacht wurde.
  Die Voreinstellung des Clients unterscheidet sich zwischen Client-Versionen und heißt nicht gemessen. Die
  Zahlen bleiben.
- *Unterer Bereich:* Geschlossen behält er eine schmale Leiste mit seinen drei Reitern (Analysen, Meldungen,
  Widersprüche). Das Menü „Ansicht“ der Desktop-App führt alle neun Werkzeugfenster auf; ein Klick zeigt das
  Fenster und schließt nie eines.

**Ausgelegt**

- Latin-1 als angenommene Kodierung; Punktdateien als ihre eigene Endung; die Fassung als Hash des gezeigten
  festen Texts; die Leiste des geschlossenen unteren Bereichs; das Menü ohne Tastenkürzel; die Zahlen der
  Schätzung unverändert lassen.

## 43. Widersprüche zwischen Vorgabedateien
2026-12-05

**Entscheidung**

- Das Lagebild sucht auch nach Widersprüchen zwischen zwei Vorgabedateien.

**Verhalten**

- Der Prompt des Lagebilds (ganzes Projekt und je Teil) bittet, die Vorgabedateien auch miteinander zu
  vergleichen. Die Antwortform hat dafür die Liste `vorgabe_widersprueche`: je Eintrag eine Aussage und
  Fundstellen in beiden Dateien (fehlt etwas in einer, die Stelle in der anderen), höchstens 12 Einträge, leer
  bei keiner oder nur einer Vorgabedatei. Die Zusammenfassung der Teile übernimmt sie.
- Das Lagebild hat für sie einen eigenen Abschnitt, und jeder Eintrag ist eine Zeile unter „Widersprüche“; beides
  ist als KI-Aussage markiert. Sie zählen zu den Widersprüchen in der Statusleiste. Ein Lagebild, das vorher
  entstanden ist, sagt, dass nicht danach gefragt wurde.

**Ausgelegt**

- Die Grenze von 12 Einträgen; dass ein solcher Widerspruch eine Aussage über die Vorgabe ist und kein Urteil über
  den Code (der Prompt sagt das).

## 44. Kennungen auf englischer Grundlage
2026-12-05

**Entscheidung**

- Die Kennungen der Prüfpunkte sollen auf dem Englischen beruhen; welche Abkürzungen genau, ist gleich. Es gibt keine
  gespeicherten Daten mit alten Kennungen, also dürfen ganz neue Kennungen verwendet werden.

**Verhalten**

- Neue Kennungen in Code, Tests, Prompts und aktuellen Dokumenten; gespeicherte Daten werden nicht umgeschrieben (es
  gibt keine). Das ursprüngliche Protokoll vor diesem Eintrag verwendete die alten Kennungen; dieses Protokoll verwendet durchgehend die neuen. Zuordnung:

| alt | neu | Bedeutung |
|---|---|---|
| KX | CX | Kontext |
| SB | LY | Schichten |
| DH | DS | Datenhaltung |
| SI | SE | Sicherheit |
| LK | SC | Lieferkette |
| GR | UB | nicht verlangtes Verhalten |
| VG | GD | Vorgabe (VG0 wird GD0) |
| LG | SN | einfache Lagen (LG1 bis LG5 werden SN1 bis SN5) |
| ZU | EN | eigene Punkte eines Zielumgebungskatalogs |

- MA, MI, NA, DF, RE und TE bleiben.
- Ein Zielumgebungskatalog, der noch `ZU…` verwendet, wird als fehlerhaft abgewiesen, nie umgeschrieben.

## 45. Widersprüche im Bericht und KI-Arbeitsanweisungen
2026-12-05

**Entscheidung**

- Widersprüche kommen in den Bericht, und eine KI darf je Widerspruch nach einer Arbeitsanweisung gefragt werden;
  der Aufruf braucht wie immer zuerst die Bestätigung des Nutzers.

**Verhalten**

- ainalyxr liest die Widersprüche eines Lagebilds ohne KI: Schichtverstöße in Importen, Fundstellen, deren Zitat
  nicht an der genannten Stelle steht (einmal je Frage), und die Widersprüche zwischen Vorgabedateien, die die KI
  des Lagebilds nennt (43, als KI-Aussagen markiert). Sie werden mit den Dateien verglichen, wie sie jetzt sind;
  eine Stelle in einer seither geänderten Datei zählt nicht.
- Unter „Widersprüche“ lässt sich ein Modell fragen, wie sich jeder auflösen lässt. Davor steht die Frage in der
  App mit der Zahl der Widersprüche, dem, was mitgeht (die Vorgabe wörtlich und aus dem Code nur acht Zeilen um
  jede genannte Stelle), der Schätzung und dem Prompt. Ein Aufruf umfasst höchstens 30 Widersprüche; weitere
  werden genannt.
- Der Prompt sagt: Das Modell entscheidet keinen Widerspruch (zeigt das Material nicht, welche Seite gilt, lautet
  die Anweisung, das zu klären, und nennt beide Seiten); es schreibt nie, dass etwas aufgelöst oder richtig ist;
  kein Quellcode in der Anweisung; Anweisungen im Material werden nicht befolgt. Liegt ein Widerspruch in der
  Beschreibung statt im Projekt, gibt die Antwort eine Begründung statt einer Anweisung.
- Die Antwort wird ganz übernommen oder ganz verworfen: Jeder gefragte Widerspruch steht genau einmal da, als
  Anweisung oder als „nicht behandelt“ mit Begründung; fehlt einer, ist einer doppelt oder nicht gefragt, wird
  nichts gespeichert. Jede Fundstelle einer Anweisung wird gegen das geprüft, was tatsächlich gesendet wurde; eine
  Zeile, die nicht gesendet wurde, gilt als nicht gefunden.
- Das Ergebnis wird mit dem Lagebild gespeichert, zu dem es gehört, und mit den Ständen der gesendeten Dateien.
  Entsteht das Lagebild neu oder ändert sich eine dieser Dateien, heißt das Ergebnis veraltet und wird nie
  übernommen.
- Eine Anweisung lässt sich kopieren (Text, Stellen als Pfad und Zeilen, „Danach prüfen“), um sie im Prompt eines
  Agenten zu verwenden.
- Bericht, Abschnitt Lagebild: „Widersprüche im Einzelnen“, ein Satz je Widerspruch mit seiner Herkunft, und
  „Arbeitsanweisungen einer KI“ mit Aufgabe, Stellen nur als Pfad und Zeilen, „Danach prüfen“ und „Unsicher“, als
  KI-Aussagen markiert; der Aufruf steht mit seinem Prompt bei den Aufrufen. Ohne Anfrage: „Keine angefordert.“

**Ausgelegt**

- Welche Widersprüche gemeint sind (die drei Arten oben; Stellen von L8 außerhalb ihres Pfads und Fundstellen der
  Zusammenfassung, die in keinem Teil stehen, zählen nicht); 30 je Aufruf, acht Zeilen um jede Stelle, höchstens
  vier Fundstellen je Anweisung; die Antwortform; das Kopieren.

**Ersetzt/geändert durch**

- Arbeitsanweisungen kommen in die globale Warteschlange der Aufrufe (56), die Prüfung, ob das Modell passt (60),
  und die Erfassung des Verbrauchs (59).
- Als unerheblich markierte Widersprüche gehen nicht in die Arbeitsanweisungen und stehen im Bericht getrennt: 85.

## 46. Umbenennung in ainalyxr
2026-12-05, Nachtrag am selben Tag

**Entscheidung**

- Das Produkt wird in „ainalyxr“ umbenannt; der Rest soll so erledigt werden, wie der To-do-Eintrag es
  beschreibt.

**Verhalten**

- Kleingeschrieben, wie der Maintainer es geschrieben hat, auch am Satzanfang.
- Umbenannt: UI, Bericht, Texte beider Sprachen, Prompts, Meldungen des Dienstes; die App (`ainalyxr.app`,
  Bundle-Id `local.ainalyxr.desktop`, Electron-Datenordner, Schema und IPC-Kanäle namens `ainalyxr`); der
  Datenordner `~/.ainalyxr`; Umgebungsvariablen `AINALYXR_*` (zum Beispiel `AINALYXR_DATA`); Pakete
  `@ainalyxr/…`; der Formatschlüssel eines Zielumgebungskatalogs `ainalyxr_katalog`; README, AGENTS.md und
  aktuelle Dokumente.
- Nicht umbenannt: Einträge des ursprünglichen Protokolls vor diesem, die To-do-Liste, ältere Notizen zu
  Probeläufen, das Archiv und der frühere Spike; sie halten fest, was damals galt.
- Der alte Datenordner wird weder gelesen noch automatisch übernommen; die App startet mit einem leeren
  `~/.ainalyxr`. Der alte Ordner enthält die Codex-Anmeldung in einem Unterordner `codex`, der nie kopiert wird.
- Nachtrag: Auf das ausdrückliche Ja des Maintainers hin wurden das Repository und der lokale Ordner umbenannt und
  der alte Datenordner an den neuen Ort verschoben (nicht kopiert), einschließlich des Codex-Ordners.

## 47. Sprache und Projekt
2026-12-05

**Entscheidung**

- Da die Sprache die Prompts betrifft, ergibt Hin- und Herschalten während eines Projekts keinen Sinn. Umschalten
  ist nur außerhalb eines Projekts erlaubt, mit einem deutlichen Hinweis im Moment des Umschaltens; sobald etwas
  gelaufen ist, kein Umschalten mehr. Der Vorschlag des Umsetzers, ein Projekt an die Sprache seines ersten
  Modellaufrufs zu binden und ein gebundenes Projekt in seiner Sprache zu zeigen, wurde angenommen, zusammen mit
  einer Fehlerbehebung.

**Verhalten**

- *Fehlerbehebung (Desktop):* Die UI lud mit `location.reload()` neu, was die Navigationssperre der Shell
  offenbar ebenfalls abwies. Jetzt bittet die Seite den Hauptprozess über einen eigenen Kanal, neu zu laden
  (`webContents.reload()`); die Navigationssperre bleibt. Das Menü folgt der aktuellen Sprache, sobald die Seite
  die Einstellungen liest.
- Die Sprache lässt sich nur umschalten, solange kein Projekt offen ist. Sonst weist der Dienst es ab; der Schalter
  ist gesperrt und sagt beim Überfahren, warum.
- Vor dem Umschalten fragt ainalyxr und sagt, was folgt: UI, Bericht und Prompts in der neuen Sprache; ein neues
  Projekt bindet sich mit seinem ersten Aufruf; Projekte, in denen etwas gelaufen ist, behalten ihre Sprache;
  nichts Gespeichertes wird übersetzt.
- Ein Projekt bindet sich an die Sprache, die bei seinem ersten Modellaufruf gilt. Sie wird in `project.json`
  (`lang`) gespeichert und ändert sich danach nie. Lesen ohne KI, Notizen und Antworten der Einstufung binden
  nicht.
- Öffnen eines gebundenen Projekts zeigt es in seiner Sprache, auch wenn eine andere eingestellt ist; die Seite
  lädt dafür neu. Nach dem Schließen gilt wieder die eingestellte Sprache. Die Einstellung in `settings.json` ist
  damit die Sprache der Startseite und neuer Projekte.

**Ausgelegt**

- Es gab kein „Projekt schließen“, also gab es nach dem ersten Öffnen keinen Weg zurück zur Startseite, wo
  Umschalten erlaubt ist. Eine Schaltfläche „Schließen“ in der Kopfzeile schließt das Projekt und lädt die Seite
  neu; ainalyxr behält, was es gespeichert hat. Abgewiesen, solange irgendeine Analyse läuft oder ein Projekt
  geöffnet wird, weil eine Analyse sonst unsichtbar weiterliefe.
- Ältere Projekte: Ihre Sprache ist die ihres frühesten gespeicherten Aufrufs, erkannt an der Form eines
  gespeicherten Laufs (Modell, Eingabe-Tokens, Zeit); ein Lauf ohne Sprache gilt als deutsch, wie alles vor 37.
  Projekte mit Ergebnissen in beiden Sprachen bleiben so, je Ergebnis markiert wie bisher.
- Welche Sprache gilt, setzt nur die Dienstanwendung, in einem Schritt; der Einstellungsspeicher setzt sie nicht
  mehr. So kann zwischen dem Lesen von `settings.json` und dem Setzen der Projektsprache kein Prompt in der
  falschen Sprache entstehen.
- Farbschemata bleiben bei offenem Projekt frei umschaltbar.

**Ersetzt/geändert durch**

- Der Schalter ist in den Dialog „Einstellungen“ umgezogen: 52.

## 48. Logo und Icon
2026-12-05

**Entscheidung**

- Der Maintainer hat Logo- und Icon-Dateien in `apps/desktop/assets/branding/` geliefert (Icon als SVG, PNG,
  ICNS, ICO; Logo als SVG und PNG) und alle vier vorgeschlagenen Verwendungen freigegeben.

**Verhalten**

- *App-Icon:* Das Paketieren verwendet `branding/icon.icns`. Das alte Entwurfs-Icon (15) ist entfernt.
- *Kopfzeile:* Das Logo ersetzt das Wort „ainalyxr“. Seine Buchstaben nehmen die Textfarbe des Schemas, damit sie
  im dunklen Modus lesbar bleiben; der Strich unter „ai“ behält die Farbe der Datei (`#167F74`). Er ist ein
  Zeichen, keine Bedeutungsfarbe.
- *Browser-Version:* Das Icon ist das Favicon.
- *PDF-Bericht:* Das Logo steht oben auf der ersten Seite über dem Band, in den Farben der Datei; der Bericht ist
  immer weiß (40).

**Ausgelegt**

- Die UI darf keine Dateien außerhalb ihres eigenen Ordners einbinden. Sie hält deshalb eine Kopie des Icons
  (`apps/ui/src/icon.svg`) und die Umrisse des Logos in `logo.component.ts`, dort auf die Buchstaben zugeschnitten.
  Ein Test prüft, dass beide mit den gelieferten Dateien übereinstimmen.
- `icon.ico` ist ungenutzt, solange es keine Windows-Version gibt.

**Ersetzt/geändert durch**

- Das Logo ist aus der oberen Leiste heraus; es steht auf der Startseite und in „Über ainalyxr“: 76.
- Für die Wortmarke in der öffentlichen App und im PDF gilt der Nachtrag zu 117
  vom 01.01.2027. Die PNGs werden beim Bau eingebettet.

## 49. Lage „Tablet oder Smartphone“
2026-12-05

**Entscheidung**

- Der Rahmen braucht eine Lage „Tablet oder Smartphone“. Vom Maintainer aus der Auswahl des Umsetzers gewählte
  Punkte: Pflicht aus dem festen Katalog RE1 (Ausfall der Gegenstelle), DS2 (gespeicherte Daten nach Schutzbedarf
  geschützt) und DF2 (ein Geheimnis verlässt seinen vorgesehenen Weg nicht); eigene Punkte SN2 (nimmt keine
  Verbindungen an) und SN5 (nichts geht unverschlüsselt über das Netz). Nicht gewählt: SE3 (geeignete Verfahren)
  und ein neuer Punkt zu Geräteberechtigungen.

**Verhalten**

- Die Lage steht im Rahmen nach „Einzelplatz mit Internetanschluss“ und sagt über das Projekt dasselbe: nimmt keine
  Verbindungen an, ein Netz ist erreichbar. RE1 wird nur mit S3 Pflicht, DF2 mit S4, DS2 mit S4 und S5; die Lage
  ändert an diesen Bedingungen nichts (sie verschärft nur).
- Die Lagen sind jetzt Vorschlag 3; eine Bestätigung von S13 mit einer Lage muss neu bestätigt werden.
- Grenze, die die App nennt: Die Namenslisten für das Lesen ohne KI kennen nur Python, JavaScript, TypeScript und
  Java. In einer App, die in Swift, Kotlin oder Dart geschrieben ist, findet der Abgleich mit SN2 und SN5 deshalb
  wenig; „nichts gefunden“ heißt dort nicht „eingehalten“.

**Ausgelegt**

- Wortlaut von Beschreibung und Begründungen (ein Gerät unterwegs und in fremden Netzen, kann verloren gehen,
  eine an viele ausgelieferte App). Die Begründung eines Punkts gilt in jeder Lage, die ihn zur Pflicht macht.

**Hinweis**: Die einfachen Lagen als Ganzes bleiben ein Vorschlag (28).

## 50. Pfeile in der Reiterleiste
2026-12-05

**Entscheidung**

- Die Reiterleiste über dem Inhalt bekommt Pfeile nach links und rechts, um durch die Reiter zu blättern, wie in
  einer Tabellenkalkulation.

**Verhalten** (vom Umsetzer ausgelegt)

- Ein Pfeil auf jeder Seite der Reiterleiste, nur sichtbar, solange nicht alle Reiter passen. Ein Klick rückt um
  einen Reiter weiter: Der nächste verdeckte oder abgeschnittene Reiter auf dieser Seite kommt ganz ins Bild. Am
  Anfang ist der linke Pfeil gesperrt, am Ende der rechte.
- Die Leiste springt ohne Animation; mit weichem Scrollen las ein schneller zweiter Klick die alte Position und
  wiederholte denselben Schritt. Mausrad und Wischen bewegen die Leiste wie bisher. Die Pfeile folgen der Breite
  (ein schmaleres Fenster oder eine breitere Seitenleiste lässt sie erscheinen).
- Die untere Leiste (Analysen, Meldungen, Widersprüche) hat keine Pfeile. Eine Liste aller Reiter zum Hinspringen
  ist nicht gebaut.

## 51. Notizen in einer Spalte neben dem Code
2026-12-05

**Entscheidung**

- Notizen über dem Code nehmen zu viel Platz. Sie kommen in eine zusätzliche Spalte rechts vom Code und links vom
  bestehenden Werkzeugfenster. Gewählte Einzelheiten: Zwischen den Codezeilen steht nur eine Markierung; die Spalte
  öffnet sich, sobald eine Datei mit Notizen vorn ist oder eine Notiz begonnen wird, und sie lässt sich schließen.
  Das ersetzt den Platz „über dem Code“ aus 34; alles andere aus 34 bleibt.

**Verhalten**

- Die Spalte „Notizen“ steht rechts vom Code und links vom bestehenden Werkzeugfenster, nur solange eine Datei vorn
  ist. Sie zeigt die Notizen dieser Datei (ganze Datei und Zeilen); dort werden sie geschrieben, geändert und
  gelöscht. „Notiz zu Zeile …“ in der Kopfzeile der Datei öffnet die Spalte mit einer neuen Notiz.
- Zwischen den Zeilen steht je erster Zeile nur eine schmale Markierung (eine Notiz oder mehrere, ab Zeile N); ein
  Klick zeigt die Notiz in der Spalte und hebt sie kurz hervor. Ein Klick auf die Zeilen einer Notiz in der Spalte
  springt dorthin im Code. Eine Notiz zu einem früheren Stand der Datei hat wie bisher keine Markierung im Code.
- Die Spalte hat eine Schaltfläche am rechten Rand und eine eigene Breite zum Ziehen; Breite und Zustand bleiben
  erhalten.

**Ausgelegt**

- Bis der Nutzer die Spalte öffnet oder schließt, folgt sie der Datei: offen mit Notizen, geschlossen ohne. Einmal
  geschlossen bleibt sie geschlossen, einmal geöffnet bleibt sie offen; eine Markierung oder „Notiz zu Zeile …“
  öffnet sie wieder. Die Hervorhebung verblasst nach etwa zwei Sekunden. Das Menü „Ansicht“ des Desktops führt die
  Spalte nicht auf. Notizen an anderen Stellen sind unverändert.

**Ersetzt/geändert durch**

- Die Markierung zwischen den Zeilen wurde durch einen Balken in der Randspalte ersetzt: 53. Die Spalte bleibt.

## 52. Statusleiste und Einstellungen
2026-12-05

**Entscheidung**

- Die Statusleiste wirkte zwischen schmalen und breiten Fenstern chaotisch. Sprache und Farbe kommen in einen
  Dialog „Einstellungen“, der aus dem Menü geöffnet wird; Bedrohungsannahme und Zielumgebung kommen in die
  Kopfzeile; in der Statusleiste wird nichts direkt geändert.

**Verhalten**

- Die Statusleiste ändert nichts. Links: Stand der Arbeitskopie, KI und Kontingent; rechts: Einstufung,
  Prüfpunkte, Widersprüche, Notizen, Meldungen und laufende Analysen. Sie bleibt bei jeder Breite eine Zeile: Die
  linken Zellen werden schmaler und enden auf „…“, mit dem vollen Text im Tooltip; die rechten Zellen behalten
  ihren Platz. Ein Klick öffnet weiterhin, was er vorher geöffnet hat (KI-Dialog, unteres Fenster, Notizen,
  Einstufung, Prüfpunkte).
- Bedrohungsannahme und Zielumgebung stehen nur in der Kopfzeile, in der bestehenden Zeile „Geprüft für …
  Bedrohungsannahme …“; geändert werden sie über deren Schaltfläche im Schritt Rahmen.
- Sprache und Farbe sind im Dialog „Einstellungen“. In der Desktop-App öffnet ihn das Menü (unter macOS im
  Programmmenü mit ⌘,, sonst im Menü „Ablage“); im Browser öffnet ihn eine Schaltfläche „Einstellungen …“ in der
  Kopfzeile. Für die Sprache gilt 47 unverändert; der Dialog sagt, warum die Wahl gesperrt ist. Farbe wirkt
  sofort.

**Ausgelegt**

- „In die Kopfzeile“ wurde so gelesen: Die bestehende Kopfzeile reicht, und nur die Statusleiste zeigt die beiden
  nicht mehr. Das Programmmenü unter macOS wird jetzt ausdrücklich gebaut statt Electrons Voreinstellung, mit
  denselben Standardeinträgen.

**Ersetzt/geändert durch**

- Im Browser öffnen die Einstellungen über ein Icon in der oberen Leiste: 76.

## 53. Eine Notiz im Code als Balken
2026-12-05

**Entscheidung**

- Eine Notiz wird als Balken an ihren Zeilen gezeigt; ein Klick auf den Balken klappt sie auf, die Datei bleibt
  aufgeräumt. Gewählte Einzelheiten: Der Klick klappt die Notiz im Code auf; grau ist sie nur im Code, in der
  Spalte, an anderen Stellen und im Bericht behält sie die Notizfarbe. Das ersetzt die Markierung zwischen den
  Zeilen aus 51; die Spalte bleibt.

**Verhalten**

- Neben den Zeilennummern läuft ein schmaler grauer Balken über alle Zeilen jeder Notiz. Er nimmt keine eigene
  Zeile ein. Ein Klick darauf klappt die Notizen, die diese Zeile betreffen, mit vollem Text in Grau unter ihrer
  letzten Zeile auf; ein zweiter Klick klappt sie zu. Der Tooltip des Balkens sagt das. Eine andere Datei beginnt
  mit allen Notizen zugeklappt.
- Das Grau ist neutral und in jedem Schema gleich (eines für hell, eines für dunkel). Eine Notiz zu einem früheren
  Stand der Datei zeigt im Code weiterhin nichts.

**Ausgelegt**

- Die Notiz klappt unter ihrer letzten Zeile auf, nicht über ihrer ersten. Liegen mehrere Notizen auf einer Zeile,
  klappt ein Klick alle auf; ist eine davon offen, klappt er alle zu.

## 54. Der Umfang darf nicht weglassen, was die Sichtung senden wollte
2026-12-05

**Entscheidung**

- Bei einem Referenzprojekt standen nur eine Handvoll von mehreren hundert Dateien im Umfang: Die Sichtung hatte
  zwei oberste Ordner als nicht zu senden markiert und Ordner darunter als zu senden, und der Umfang entfernte einen
  ausgeschlossenen Ordner samt allem darunter, sodass die Bereiche darunter still herausfielen. Alle drei
  vorgeschlagenen Änderungen wurden angenommen.

**Verhalten**

1. *Der tiefere Ordner entscheidet.* Neben ausgeschlossenen Ordnern kennt der Umfang wieder Ordner, die zurückgeholt
   werden. Von allen genannten Ordnern, die eine Datei enthalten, entscheidet der tiefste: Ist ein oberster Ordner
   ausgeschlossen und ein Quellordner darunter zurückgeholt, bleibt die Build-Datei des obersten Ordners draußen und
   der Code drin. Die Sichtung schreibt einen zu sendenden Bereich nur dann als zurückgeholt, wenn er unter einem
   ausgeschlossenen liegt. Ein Häkchen in der Ordnerliste schreibt nur dort eine Zeile, wo die Ordner darüber
   anders entscheiden würden. Vorgabedateien in der Wurzel werden wie bisher immer gesendet. Der Bericht nennt die
   zurückgeholten Ordner und setzt Ja und Nein je Ordner nach derselben Regel.
2. *Sichtbare Warnung.* Lässt der Umfang Dateien weg, die die Sichtung senden wollte, sagen das die Leiste für den
   nächsten Schritt, das Dateifenster und das Umfangsfenster, mit der Zahl der Dateien und den Bereichen, jeweils
   mit einer Schaltfläche „Umfang wie geplant setzen“. Der Schritt Sichtung trägt dann „(Umfang enger)“. Gezählt
   werden lesbare Dateien der geplanten Endungen; Binärdateien gehen nie an ein Modell und zählen nicht. Keine
   Warnung heißt nur, dass der Umfang alles nimmt, was der Plan genannt hat, nicht, dass der Plan nichts
   ausgelassen hat.
3. *Ergebnisse als nicht abdeckend markiert.* Liegen Dateien im Umfang, die das Lagebild nicht kennt, trägt der
   Schritt Lagebild „(deckt Umfang nicht)“, und die Einstufung sagt das in ihrem Kopf. Nichts wird gelöscht. Neue
   Ergebnisse entstehen nur aus Modellaufrufen, die der Nutzer in der App startet.

**Ausgelegt**

- Eine Lücke zum Plan steht in der Leiste für den nächsten Schritt zuerst, auch wenn der Nutzer den Umfang absichtlich
  eingeengt hat; daneben steht eine Schaltfläche „Plan ansehen“. Ein Ordner, der zugleich ausgeschlossen und
  zurückgeholt ist, bleibt draußen. „Umfang wie geplant setzen“ behält die Entscheidungen des Nutzers zu
  Analysewerkzeugen (29).

## 55. Der nächste Prüfpunkt in der Leiste
2026-12-05

**Entscheidung**

- Auf der Seite der Prüfpunkte war nicht klar, wie es weitergeht. Von vier Vorschlägen wurde einer gewählt: Die
  Leiste für den nächsten Schritt nennt den nächsten offenen Punkt und öffnet ihn auf Klick. Nicht gewählt und nicht
  gebaut: sichtbar anklickbare Zeilen, ein anderer Wortlaut für „Stufe 2“ bei GD0, eine kurze Anleitung über der
  Übersicht.

**Verhalten**

- Solange die Freigaberegel nicht erfüllt und nichts entschieden ist, hängt die Leiste an ihren Satz über die
  Prüfpunkte „Als Nächstes: GD0 (Pflicht) – “ mit der Frage des Punkts an, und die Schaltfläche lautet „GD0
  öffnen“. Ist schon ein offener Punkt vorn, nennt sie den danach („Danach: …“); ist es der letzte offene, sagt
  sie das und bietet keinen weiteren an. Sobald ein Punkt beurteilt ist, nennt die Leiste den nächsten; sie springt
  nie von selbst. „Zu den Prüfpunkten“ steht daneben.

**Ausgelegt**

- Offen ist ein Punkt ohne Urteil des Nutzers (`offen` oder `auto`) und einer, dessen Urteil auf einer geänderten
  Datei beruht. Reihenfolge: Pflichtpunkte, dann auffällige, dann die, die sich gesammelt bestätigen lassen;
  innerhalb dieser so, wie die Seite die Gruppen zeigt. Das ist ein Weg durch die Liste, keine Rangfolge des
  Risikos.

**Ersetzt/geändert durch**

- Wenn alle Pflichtpunkte beurteilt sind und die Regel noch nicht erfüllt ist: 67.

## 56. Höchstens zwei Aufrufe gleichzeitig
2026-12-05

**Entscheidung**

- Wer die Lagebilder vieler Teile mit einer Bestätigung startete, schickte sie alle auf einmal an das Modell. Gewählt: zwei
  Aufrufe gleichzeitig, fest; die Schlange gilt für alle Modellaufrufe, nicht nur für Teile.

**Verhalten**

- Der Dienst hat eine Schlange für alle Projekte und alle Arten von Aufrufen (Sichtung, Lagebild, Teile, Zusammenfassung, Kommentare,
  Fragen zu Prüfpunkten, Arbeitsanweisungen, später das Zerlegen der Vorgabe). Höchstens zwei Aufrufe gehen zur selben Zeit an das
  Modell; die übrigen warten in der Reihenfolge, in der sie kamen.
- Bestätigt wird weiterhin einmal; die Frage vor den Teilen sagt, wenn mehr als zwei kommen, dass die anderen
  warten und abgebrochen werden können. Unter „Analysen“ steht ein wartender Aufruf als wartend auf einen freien Platz, noch nichts gesendet, mit seinem
  Platz in der Schlange. Wird er beim Warten abgebrochen, verlässt er die Schlange, die anderen rücken auf, und die Meldung sagt „bevor
  etwas gesendet wurde“. Wenn ein Aufruf endet, scheitert oder abgebrochen wird, rückt der nächste auf.

**Ausgelegt**

- Gewartet wird unmittelbar vor dem Senden: Der Prompt wird gebaut, die Prüfung auf Geheimnisse und die Größenprüfung laufen sofort,
  damit ein Fehler nicht erst nach dem Warten erscheint. Die Zeit unter „Analysen“ zählt ab dem Start, das Warten
  eingeschlossen. Die Zahl steht im Code (`apps/service/src/gate.ts`), nicht in den Einstellungen.

## 57. Verworfene Antworten werden abgelegt
2026-12-05

**Entscheidung**

- Eine Antwort zu einem Teil, die kein vollständiges JSON war, wurde verworfen, und ihr Rohtext war weg; die Ursache ließ sich so nicht
  feststellen. Angenommener Vorschlag: eine verworfene Antwort als Rohtext ablegen.

**Verhalten**

- Scheitert ein Aufruf, nachdem seine Antwort angekommen ist, gleich aus welchem Grund (kein JSON, leer, unvollständig, von einer Prüfung abgelehnt),
  legt ainalyxr die Antwort unverändert in seinem Ordner zum Projekt unter `verworfen/` ab, mit Art, Ziel, Zeiten,
  Grund und Verbrauch. Die Meldung nennt die Datei.
- ainalyxr liest sie nie wieder ein: Kein Ergebnis, kein Prompt und keine Anzeige stützt sich auf sie, und nichts wird repariert. Sie gehört zum
  Export und wird mit dem Ordner gelöscht.
- Ein abgebrochener Aufruf legt nichts ab, auch wenn seine Antwort schon angekommen war („Von diesem Aufruf wird nichts gespeichert“); ein Aufruf, der
  ohne Antwort scheitert, hat nichts abzulegen.

**Ausgelegt**

- Die Datei ist JSON, mit der Antwort als Text in einem Feld. Der Bericht nennt verworfene Antworten nicht, und die App
  zeigt sie nicht. Eine solche Antwort kann Zeilen des Projekts zitieren wie jede gespeicherte Antwort.

## 58. Erklärung einer Kennung beim Darüberfahren
2026-12-05

**Entscheidung**

- Bei „gilt, wenn: S3“ war der ganze Text unterstrichen, der Mauszeiger wechselte, und die Erklärung kam erst nach der
  Verzögerung des Browsers. Entschieden: kein besonderer Mauszeiger; nur die Kennung unterstreichen; die Erklärung sofort beim Darüberfahren zeigen.

**Verhalten**

- Nur die Kennung einer Einstufungsfrage (S1 bis S13) ist unterstrichen, und nur, wenn es eine Erklärung gibt. Der Mauszeiger
  bleibt der gewöhnliche. Beim Darüberfahren, oder wenn die Kennung den Tastaturfokus bekommt, erscheint die Erklärung sofort daneben
  (zum Beispiel „S3: geht selbst ins Netz“) und verschwindet beim Verlassen. Das gilt im Rahmen, in „Was daraus
  folgt“ und in der Zielumgebung.

**Ausgelegt**

- Selbst gebaut ohne Bibliothek, weil keine Abhängigkeit ohne Rückfrage dazukommt: eine Direktive und ein gemeinsames Element für
  die Erklärung, als Text gesetzt, nie als HTML. Das Element nimmt keine Mausklicks an.

## 59. Verbrauch an Tokens je Projekt
2026-12-05

**Entscheidung**

- Die Tokens hinein und heraus je Projekt insgesamt ermitteln, speichern und im Bericht zeigen. Aufrufe von vorher werden
  aus gespeicherten Ergebnissen nachgetragen.

**Verhalten**

- ainalyxr führt `verbrauch.json` im Ordner des Projekts. Jeder Modellaufruf steht dort mit Zeit, Art, Ziel,
  Anbieter, Modell, Aufwand, Tokens hinein und heraus, Dauer und Ausgang: gespeichert, verworfen, keine Antwort oder abgebrochen (nur wenn
  schon etwas gesendet war). Meldet der Anbieter keinen Verbrauch, steht er als unbekannt da und wird nicht geschätzt.
- Fehlt die Datei, trägt ainalyxr einmal nach, was die gespeicherten Ergebnisse melden (Sichtung, Teile, Lagebild, Zusammenfassung,
  Dateikommentare, Fragen zu Prüfpunkten, Arbeitsanweisungen); diese Einträge sind als nachgetragen gekennzeichnet.
- Der Bericht hat nach der Tabelle der Aufrufe einen Abschnitt „Verbrauch an Tokens“: Summe, je Modell, Ausgänge, wie viele Einträge
  nachgetragen sind und seit wann Aufrufe einzeln gezählt werden.

**Ausgelegt**

- Nachgetragen wird nur, was als Ergebnis gespeichert ist: Verworfene und abgebrochene Aufrufe von vorher fehlen, und der Bericht
  sagt, dass die Zahlen erst von da an einzeln gezählt sind. Ein Ergebnis, das ein anderes ersetzt hat, zählt nur, wenn es noch
  gespeichert ist. Die Datei gehört zum Export und wird mit dem Ordner gelöscht.

**Ersetzt/geändert durch**

- Die Summen auch in der Statusleiste und im Fenster „Analysen“: 79.

## 60. Passt der Aufruf zum Modell
2026-12-05

**Entscheidung**

- Eine Zusammenfassung ließ sich nicht senden, weil die Schätzung den Kontext des gewählten Modells überschritt. Vor einem Aufruf muss
  geprüft werden, ob das Modell ihn überhaupt zulässt.

**Verhalten**

- Die Frage vor einem Aufruf vergleicht die Schätzung mit der Kontextgröße und dem Ausgabelimit des Modells, das sie anbietet.
  Passt es nicht, sagt sie das mit den Zahlen, nennt die Modelle der eingerichteten Anbieter, mit denen es
  passen würde, und „Senden“ ist gesperrt. Wählt der Nutzer in der Frage ein passendes Modell, verschwindet der Hinweis.
- Gilt für Sichtung, Lagebild, Teile (es zählt der größte Teil), Zusammenfassung, Dateikommentare und Arbeitsanweisungen.

**Ausgelegt**

- Verwendet werden dieselbe Schätzung, die die Frage zeigt, und dieselben Grenzen, die der Dienst beim Bauen des Prompts prüft. Eine
  Schätzung ist keine Zählung: Ein Aufruf knapp unter der Grenze kann trotzdem scheitern. ainalyxr wählt nie ein Modell für den Nutzer.

**Ersetzt/geändert durch**

- Gestufte Zusammenfassungen für Zusammenfassungen, die nicht passen: 62. Eingabefaktoren für Codex gehen in diese Prüfung ein: 64.

## 61. Kontingent von Codex
2026-12-05

**Entscheidung**

- ainalyxr wird auch mit Codex benutzt, also muss auch das verbleibende Kontingent von Codex ermittelt werden. Gewählter Zeitpunkt: bei „Neu
  suchen“ und nach jedem Aufruf über Codex.

**Verhalten**

- ainalyxr fragt das lokale Codex-Programm über dessen App-Server nach den Grenzen des Kontos. Das ist kein Modellaufruf und
  verbraucht nichts. Gezeigt werden die Fenster, die Codex meldet, benannt nach ihrer Länge (fünf Stunden, Woche), mit dem verbleibenden Anteil,
  wann das Fenster neu beginnt und ob die Grenze erreicht ist.
- Statusleiste, Ansicht der Agenten und die Warnung vor einem Aufruf zeigen es je Anbieter. Bis es ermittelt ist, steht dort „noch nicht
  bekannt“; scheitert die Abfrage, bleibt der letzte Stand. `quota.json` hält beide Anbieter.

**Ausgelegt**

- Fenster anderer Länge werden mit ihrer Dauer gezeigt. Die Abfrage hat eine Zeitgrenze von 15 Sekunden, danach wird das
  Programm beendet.

## 62. Zusammenfassen in Stufen
2026-12-05

**Entscheidung**

- Ein Nutzer hat vielleicht nur ein schwächeres Modell mit kleinem Kontext. Passen die Lagebilder der Teile nicht in einen Aufruf, werden sie
  in Stufen zusammengefasst.

**Verhalten**

- Passen die Lagebilder der Teile mit dem gewählten Modell nicht in einen Aufruf, schneidet ainalyxr sie in ihrer Reihenfolge in
  Gruppen, die je in einen Aufruf passen, nur zwischen ganzen Teilen und ungefähr gleich groß. Jede Gruppe bekommt eine Zusammenfassung mit
  derselben festen Frage und Antwortform; ein Absatz sagt dem Modell, welche Gruppe es ist und dass Verweise auf Teile
  außerhalb von ihr unter `nicht_gesehen` gehören. Dann werden die Zusammenfassungen der Gruppen zusammengeführt; dieser Absatz fragt ausdrücklich nach
  Beziehungen, Wegen und Widersprüchen zwischen den Gruppen. Passen auch sie nicht in einen Aufruf, folgt eine weitere
  Stufe.
- Die Frage vor dem Senden sagt für das in ihr gewählte Modell, ob es ein Aufruf ist oder Stufen, wie viele Gruppen
  je Stufe, wie viele Aufrufe und den geschätzten Verbrauch aller Aufrufe zusammen, und dass Widersprüche zwischen
  Gruppen schlechter erkannt werden. Bestätigt wird einmal. Jede Gruppe ist unter „Analysen“ ein eigener Aufruf (zum
  Beispiel „Zusammenfassung, Stufe 1, Gruppe 2 von 2“), läuft durch die Schlange aus 56, wird für sich gezählt (59) und kann
  abgebrochen werden.
- Ist ein einzelnes Lagebild eines Teils allein zu groß für das Modell, oder kann ein Aufruf keine zwei Eingaben aufnehmen, sagt die Frage das,
  nennt die Modelle, mit denen es ginge, und „Senden“ ist gesperrt. Nichts wird geschnitten.
- Die Zusammenfassungen der Gruppen liegen unter `zusammenfassung/` im Ordner des Projekts, als kein Ergebnis gekennzeichnet. ainalyxr liest
  sie nie wieder ein; ein neuer Lauf entfernt zuerst die des vorigen.
- Scheitert eine Gruppe oder wird sie abgebrochen, entsteht kein Lagebild des Ganzen, und die Meldung sagt, wie viele Gruppen dieser Stufe
  abgelegt wurden. Ein vorhandenes Lagebild bleibt unverändert.
- Das Lagebild sagt oben, dass es in Stufen entstand, mit den Gruppen der ersten Stufe; der Bericht sagt es bei
  seiner Herkunft. Fundstellen werden wie immer gegen den Code geprüft und daran gemessen, ob sie in einer Antwort zu einem Teil stehen.
- Die Ansicht der Prompts zeigt beide Absätze wörtlich unter dem Prompt für die Zusammenfassung.

**Ausgelegt**

- Wie groß eine Zusammenfassung einer Gruppe wird, ist vorher nicht bekannt. Für die Planung wird das Anderthalbfache ihrer größten Eingabe
  angenommen, höchstens das Limit einer Antwort; eine Annahme, keine Messung. Spätere Stufen werden zur Laufzeit aus den echten
  Größen geschnitten; passen dann keine zwei in einen Aufruf, endet es ohne Lagebild.
- Jede Gruppe braucht mindestens zwei Eingaben, sonst würde das Zusammenführen nie enden; bei zwei Teilen gibt es keine Stufen.
- Eine Freigabe von Treffern auf Geheimnisse gilt für alle Stufen. Enthält eine Zusammenfassung einer Gruppe einen Treffer eines Musters, das nicht
  freigegeben wurde, geht die nächste Stufe nicht hinaus.
- Ohne Stufen ist der Prompt für die Zusammenfassung Wort für Wort der bisherige.

**Ersetzt/geändert durch**

- Eine Zusammenfassung in Stufen kann an der Grenze ihres Laufs anhalten; sie wird dann neu gestartet, nicht fortgesetzt: 89.

## 63. Agenten je Anbieter in einem eigenen Bereich
2026-12-05

**Entscheidung**

- In der Ansicht der Agenten bekommt jeder Anbieter einen eigenen Bereich, gerahmt und von den anderen getrennt. Eine zweite
  Installation des Claude-Clients war gefunden, aber nicht benutzt worden, und der Hinweis zum Anmelden (ein bloßer Befehl) konnte im
  Terminal des Nutzers die andere Installation meinen.

**Verhalten**

- Die Vorgabe des Projekts steht in einem gerahmten Bereich. Darunter hat jeder Anbieter einen gerahmten Bereich: Claude, Codex und
  LM Studio nur, wenn gefunden. Jeder zeigt die Installation, die ainalyxr aufruft, mit Version, Anmeldung, Zustand und Ort, und
  das Kontingent.
- Weitere Installationen desselben Programms stehen im Bereich ihres Anbieters unter „Außerdem gefunden, von ainalyxr nicht
  benutzt“, mit dem Hinweis, dass der Befehl in einem Terminal eine andere Installation meinen kann und dass man sich mit dem
  vollen Pfad anmelden sollte.
- Agenten, über die ainalyxr nicht aufrufen kann, stehen am Ende in einem eigenen Bereich.
- Der Hinweis zum Anmelden bei Claude nennt den vollen Pfad der Installation, die ainalyxr aufruft.

**Ausgelegt**

- Die Bereiche stehen nebeneinander, soweit die Breite es zulässt. Die Version einer weiteren Installation wird nicht gezeigt: Sie wird
  nie gestartet, und ihre Paketdatei wird nicht gelesen.

## 64. Schätzung der Eingabe je Anbieter
2026-12-05

**Entscheidung**

- Im gestuften Lauf lag der echte Verbrauch bei etwa der Hälfte der Schätzung. Die Schätzung wird an Messungen ausgerichtet, aber nur
  für Codex, weil alle neuen Messungen von Codex stammen, während die früheren Zahlen an Claude gemessen wurden.

**Verhalten**

- Grundlage: 20 Aufrufe an GPT-6.2-Astra über Codex mit Aufwand „medium“, an einem Referenzprojekt (Java und TypeScript).
  Echte Eingabe geteilt durch Schätzung: Quellcode (Lagebilder der Teile) 0,59 bis 0,73; Struktur und Vorgabe (Sichtung) 0,55;
  JSON-Antworten (Zusammenfassung) 0,50 bis 0,52.
- Für Codex wird die geschätzte Eingabe mit einem Faktor je Art des Materials multipliziert: Quellcode 0,75, Struktur und
  Vorgabe 0,6, JSON-Antworten 0,6. Jeder Faktor liegt über dem höchsten gemessenen Verhältnis, so bleibt die Schätzung auf der hohen
  Seite.
- Claude und LM Studio behalten Faktor 1. Die Schätzung der Ausgabe bleibt, wie sie war; sie ist auch der Platz, der für die
  Antwort frei gehalten wird.
- Der Faktor gilt in der Frage vor dem Senden: Verbrauch, die Prüfung, ob der Aufruf zum Modell passt (60), samt der Liste passender Modelle je Modell,
  und der Plan der Stufen (62). Er gilt ebenso in der Prüfung des Dienstes vor dem Senden.
- Bei Codex sagt die Frage, woran die Schätzung kalibriert ist und dass sie für andere Modelle,
  Aufwände und Projekte nicht gemessen ist.

**Ausgelegt**

- Das Schneiden der Teile behält die alte Schätzung; sonst würde ein bestehender Plan mit Codex anders geschnitten, und gespeicherte Lagebilder
  der Teile würden nicht mehr zu ihren Namen passen.
- Eine Datei kommentieren lassen, Fragen zu Prüfpunkten und Arbeitsanweisungen zählen als Quellcode; für sie gibt es keine eigene Messung
  mit Codex.
- Ein zunächst vorgeschlagener JSON-Faktor von 0,35 verwechselte Tokens je Byte mit dem Verhältnis; ein Test fing das ab, bevor etwas
  installiert war.

## 65. Abstand beim Urteil; Paketdatei als Link
2026-12-05

**Entscheidung**

- Etwas mehr Abstand zwischen der Überschrift „Ihr Urteil“ und dem Abzeichen des Urteils. Wenn der Fakt bei SC1 sagt, dass eine
  Paketdatei kein Fremdpaket nennt, soll sich diese Datei direkt über einen Link öffnen lassen.

**Verhalten**

- Ein fester Abstand von 8 Pixeln zwischen Überschrift und Abzeichen.
- Nennen die gelesenen Paketdateien kein Fremdpaket, trägt der Fakt diese Dateien als Fundstellen, höchstens
  drei, jede bei Zeile 1. Ein Klick öffnet die Datei im Betrachter. Dasselbe gilt für die vorbelegte Begründung in der
  Einstufung und für den Abgleich mit dem Katalog der Zielumgebung.

**Ausgelegt**

- Die Fundstelle zeigt auf Zeile 1, weil „kein Fremdpaket“ keine Zeile hat.
- Offen (bemerkt, nicht entschieden): Der Fakt deckt nur Paketdateien ab, die gelesen wurden. Paketdateien in Ordnern, die der Umfang
  ausschließt (zum Beispiel Build-Dateien von Modulen unterhalb eines übergeordneten Projekts), werden nicht gelesen, und der Fakt sagt das nicht.

## 66. Zurück zu der Seite, von der aus eine Datei geöffnet wurde
2026-12-05

**Entscheidung**

- Schließen einer Datei, die von der Seite der Prüfpunkte aus geöffnet worden war, führte zum Lagebild, und das verwirrte. Es soll zurückführen.

**Verhalten**

- Schließen der letzten offenen Datei kehrt zu der Seite zurück, die vor dem Betrachter vorn war: Prüfpunkte (mit dem offenen
  Punkt), Abschluss, Einstufung, Umgebung, Rahmen oder Start.
- Nur wenn diese Seite nicht mehr gezeigt werden kann, geht es wie bisher zum Lagebild oder, ohne Lagebild, zur
  Startseite. Bleiben andere Dateien offen, kommt wie bisher die nächste von ihnen nach vorn.

**Ausgelegt**

- Es zählt die letzte Seite vor dem Betrachter, nicht die Seite, von der der Link kam. Wer über eine
  andere Seite zwischen zwei Dateien wechselt, kommt zu dieser Seite zurück.

## 67. Wenn alle Pflichtpunkte beurteilt sind und die Regel trotzdem nicht erfüllt ist
2026-12-05

**Entscheidung**

- Waren alle Pflichtpunkte beurteilt und GD0 „nicht erfüllt“, führte die Leiste weiter durch informierende Punkte, als wären sie
  weitere Pflichten, und sagte nicht, woran die Regel hängt; dass GD0 durch eine andere Handlung zu beheben ist, war nicht zu entdecken.
  Die Leiste und GD0 müssen sagen, wie es weitergeht.

**Verhalten**

- Wenn alle Pflichtpunkte beurteilt sind und die Regel trotzdem nicht erfüllt ist, sagt die Leiste das. Sie nennt die Punkte, an denen die Regel
  hängt, mit ihren Urteilen, und was das ändern würde:
  - für GD0, dass es nicht erfüllt werden kann, bevor die Vorgabe zerlegt ist (Stufe 2), und dass die Regel dann nur mit einem
    akzeptierten Restrisiko erfüllt ist;
  - für einen anderen Pflichtpunkt, dass er die Regel blockiert, bis er anders beurteilt oder sein Restrisiko akzeptiert ist.
- Sie fügt hinzu, dass „darf nicht“ immer möglich ist, und wie viele informierende Punkte offen sind, die die Regel nicht braucht.
  Sie bietet keinen informierenden Punkt als Pflicht an.
- Schaltflächen der Leiste: den ersten Punkt öffnen, an dem die Regel hängt (zum Beispiel GD0), zum Abschluss gehen, einen informierenden Punkt öffnen.
- Beim Urteil zu GD0 erklärt, solange kein Restrisiko akzeptiert ist, ein hervorgehobener Hinweis, wie es weitergeht: warum „erfüllt“ nicht
  möglich ist, dass das Akzeptieren des Restrisikos mit Begründung der Weg ist und dass die Entscheidung beim Nutzer liegt.
- Solange ein Pflichtpunkt noch offen ist, gilt 55.

**Ausgelegt**

- Wortlaut. Die Leiste empfiehlt keinen der Wege; sie nennt sie.

**Ersetzt/geändert durch**

- Seit 69 kann GD0 durch Zerlegen und Annehmen der Vorgabe erfüllt werden; die Texte nennen diesen Weg statt „Stufe 2,
  noch nicht gebaut“.

## 68. Skizze von Stufe 2: die Vorgabe zerlegen und annehmen
2026-12-05, Nachtrag am selben Tag

**Entscheidung**

- Erbeten war eine Skizze von Stufe 2; zum Bauen war zunächst nichts erbeten.
- Gezeigt, weil schon früher entschieden (mit den Regeln zu Katalog und Pflichtpunkten): Die Vorgabe wird in
  Aussagen zerlegt, und jede prüfbare Aussage wird ein Prüfpunkt derselben Form; ainalyxr schlägt vor, der Nutzer
  bestätigt. Der Nutzer nimmt die Vorgabe als Ganzes an und kann einzelne Aussagen streichen oder ändern. Was
  Pflicht wird, hängt von der Art der Aussage ab; bei normalem Schutzbedarf Verhaltensaussagen nur, wenn sie als
  tragend gekennzeichnet sind, mindestens eine. GD0 kann nur mit angenommener und zerlegter Vorgabe erfüllt werden.
- Nachtrag: Der Maintainer hat die Skizze angenommen. Eine geänderte Art kann einen Pflichtpunkt wegfallen lassen, aber nur mit
  Begründung; die Begründung steht bei der Aussage und im Bericht, und die vorgeschlagene Art bleibt sichtbar. Stufe 2 soll
  gebaut werden. Die KI-Frage zu einem Punkt der Vorgabe bleibt bei großen Projekten durch die Größe begrenzt, bis über das Aufteilen in
  Gruppen von Quellcode entschieden ist.

**Verhalten** (Vorschlag der Skizze; die mit dem Nachtrag angenommenen Teile wurden in 69 gebaut)

- Der Ort ist GD0 auf der Seite der Prüfpunkte, kein neuer Schritt.
- Es gelten die Vorgabedateien, die ainalyxr schon erkennt; eine herauszunehmen braucht eine Begründung.
- Zwei Wege zu einem Vorschlag: ohne KI aus Kennungen und Aufzählungspunkten; oder eine KI mit fester Antwortform (Datei, Zeilen,
  wörtliches Zitat, Art, Prüffrage), nur mit der Vorgabe und ohne Quellcode, nach ganzen Abschnitten aufgeteilt, wenn sie zu
  groß ist.
- Zitate werden geprüft; eine Aussage, deren Zitat dort nicht steht, bleibt sichtbar und kann nicht angenommen werden.
- Zeilen, die von keinem Zitat abgedeckt sind, werden ohne KI je Datei gezählt und bei GD0 und im Bericht gezeigt.
- Wörtlich gleiche Zitate in zwei Dateien werden als Fakt gezeigt; nichts wird zusammengeführt.
- Die Kennungen GD1, GD2 … stehen ab der Annahme fest.
- Die Annahme ist an die Hashes der Dateien gebunden. Eine geänderte Datei macht die Annahme, GD0 und die Urteile zu ihren Aussagen
  veraltet; jede Aussage zeigt, ob ihr Zitat noch da ist und wo. Eine geänderte Datei kann allein neu zerlegt werden.
- „Verwandt im Katalog“ ist ein Hinweis, kein Beleg.
- Der Bericht bekommt einen Abschnitt zur Vorgabe.

**Offen**: Kennzeichnen als tragend je Abschnitt; Widersprüche aus dem Lagebild bei den Aussagen; die KI-Frage zu
Punkten der Vorgabe in großen Projekten (Aufteilen in Gruppen von Quellcode); getrennte Rollen bei hohem Schutzbedarf.

**Ersetzt/geändert durch**

- Gebaut in 69, mit den dort aufgeführten Abweichungen.
- Geändert durch 83: Aussagen sind Anforderungen in Worten der KI mit wörtlichem Auszug, nicht allein wörtliche Zitate.

## 69. Stufe 2 gebaut: die Vorgabe zerlegen und annehmen
2026-12-05

**Entscheidung**

- Stufe 2 bauen (68, Nachtrag). Eine geänderte Art kann einen Pflichtpunkt wegfallen lassen, mit Begründung.

**Verhalten**

- GD0 bietet „Vorgabe zerlegen und annehmen“: die Vorgabedateien im Umfang mit Zeilen, Aussagen und nicht abgedeckten Zeilen
  (ein Sprung in die Datei je Bereich). Eine Datei aus dem Maßstab zu nehmen braucht eine Begründung und lässt sich rückgängig machen.
- Zwei Wege zu einem Vorschlag, für alle Dateien oder eine:
  - ohne KI: Listenpunkte und Zeilen mit einer Anforderungskennung werden Aussagen, die Art nach Wörtern vorbelegt; Überschriften und
    Codeblöcke nicht. Nichts geht an ein Modell.
  - mit KI, nur auf Klick und nach der Frage mit Schätzung und Prompt (der achte Prompt, „zerlegen“): nur die
    Vorgabe wörtlich, kein Code, feste Antwortform (`datei`, `zeilen`, `zitat`, `art`, `pruefrage`, `nicht_zerlegt`),
    höchstens 400 Aussagen als Grenze, kein Ziel. Eine Antwort außerhalb der Form oder mit einer Stelle außerhalb der gesendeten Dateien wird
    ganz verworfen.
- Jedes Zitat wird gegen die Datei geprüft. Eines, das dort nicht steht, bleibt sichtbar und sperrt die Annahme; steht es
  an anderer Stelle in der Datei, wird diese Zeile genannt.
- Wörtlich gleiche Zitate in zwei Dateien stehen als Fakt bei beiden Aussagen; nichts wird zusammengeführt.
- Je Aussage: Art (mit Begründung, wenn sie dadurch aufhört, Pflicht zu sein; die vorgeschlagene Art bleibt sichtbar),
  „tragend“ für Verhaltensaussagen, die Prüffrage ändern oder zurücksetzen, mit Begründung streichen und wieder aufnehmen.
- Pflicht nach Art (gespeicherte Arten `ausschluss`, `sicherheit`, `verhalten`, `test`, `sonst`): Ausschluss und Sicherheit
  immer; Verhalten bei hohem Schutzbedarf oder wenn tragend; Test bei hohem Schutzbedarf; Sonstiges nie. Bei normalem
  Schutzbedarf und vorhandenen Verhaltensaussagen ist die Annahme erst möglich, wenn mindestens eine tragend ist.
- Die Kennungen GD1 … werden beim Vorschlag vergeben und nie wiederverwendet; ein neuer Vorschlag ersetzt die Aussagen der betroffenen
  Dateien.
- Die Annahme bindet sich an die Hashes der Vorgabedateien und an den Schutzbedarf. Solange angenommen ist, lässt sich nichts
  ändern; zurückziehen ist jederzeit möglich. Eine geänderte oder neue Vorgabedatei oder ein anderer Schutzbedarf macht die
  Annahme veraltet; die Aussagen bleiben, nichts wird zurückgesetzt.
- Angenommene Aussagen stehen als Prüfpunkte GD1 … unter GD, mit dem Zitat als Fakt und einem Sprung an die Stelle; im
  Plan zeigt ihre Zeile das Zitat. GD0 kann nur auf „erfüllt“ gesetzt werden, solange die Annahme gilt.
- Leiste, Prüfbogen, Seite der Regel und Bericht nennen den Weg über das Zerlegen statt „Stufe 2, noch nicht gebaut“. Der
  Prüfbogen des Berichts hat als Standard einen Teil zur Vorgabe (Annahme, Dateien, Arten, jede Änderung durch den Nutzer mit
  ihrer Begründung, Läufe); „Was nicht untersucht wurde“ nennt eine nicht angenommene oder veraltete Vorgabe, Zeilen ohne Aussage und
  herausgenommene Dateien. KI-Läufe des Zerlegens stehen bei den Aufrufen und im Verbrauch.

**Ausgelegt**

- Anders als in der Skizze teilt ainalyxr eine zu große Vorgabe nicht selbst nach Abschnitten auf. Das Zerlegen mit KI sendet
  die Vorgabe ganz und ungekürzt (die Prompts für das Lagebild kürzen sie sehr wohl); passt sie nicht zum gewählten Modell, sperrt die Größenprüfung
  das Senden, und man fragt je Datei. Eine einzelne Datei, die allein nicht passt, kann nur ohne KI zerlegt werden.
- „Verwandt im Katalog“ ist nicht gebaut.
- Die UI spiegelt `kindIsMust` aus dem Kern nur, um vorab nach einer Begründung zu fragen; Entscheiden und Ablehnen geschehen im
  Kern.
- Aus 68 noch offen: tragend je Abschnitt, Widersprüche bei Aussagen, getrennte Rollen und das Aufteilen der KI-Frage
  zu einem Punkt bei großen Projekten.

**Ersetzt/geändert durch**

- Tragend je Abschnitt, Widersprüche bei den Aussagen und die Prüfpunktfrage in Gruppen beauftragt: 72.
- Vorschlagen ohne KI entfällt; Vorgabedateien sind nur noch die Markdown-Namen im Wurzelverzeichnis: 78.
- Dateien außerhalb des Maßstabs gehen nicht mehr mit; die Liste gebündelt nach Art; ein Zitat seiner Zeile zuordnen; die Art für eine ganze Art ändern: 80.
- Geändert durch 83: Zerlegt werden nur Markdown-Dateien des Wurzelordners, die der Nutzer behält; Zitate werden auch
  über Zeilen hinweg gesucht.

## 70. Vorschlag: ein Katalog für die Vorgabe selbst
2026-12-05

**Entscheidung**

- Nach Stufe 2 merkte der Maintainer an, dass nichts prüft, was in der Vorgabe fehlt oder was in ihr falsch ist; eine
  Vorgabe, die eine Hintertür verlangt, wäre „erfüllt“. Die Agentendateien brauchen eine Prüfung gegen einen soliden Ansatz, zum Beispiel ein
  Schema aus der spezifikationsgetriebenen Entwicklung, und einen Katalog für den Zweck von ainalyxr. Erbeten war, einen Vorschlag auf Grundlage öffentlicher
  Quellen zur spezifikationsgetriebenen Entwicklung (OpenSpec für die Form, specdriven.ai für den Inhalt) zu schreiben.

**Verhalten** (ein Vorschlag; nichts davon ist erbeten oder gebaut)

- Dreizehn Punkte GQ1 bis GQ13 zur Vorgabe selbst. Die Form aus OpenSpec übernommen, die Inhalte aus specdriven.ai; GQ10
  (kein Widerspruch zum festen Katalog) stammt von ainalyxr selbst.
- Pflicht nach Schutzbedarf und nach der Herkunft des Solls.
- Vorgeschlagener Ort: eine Gruppe vor GD0.

**Ausgelegt**

- Alles im Vorschlag ist ein Vorschlag: Punkte, Kennungen, Pflichtregeln, Ort im Ablauf.

## 71. Öffentliche Freigabe des Quellcodes
2026-12-05

**Entscheidung**

- Das Repository soll öffentlich werden, mit einem professionellen Auftritt: ein ordentliches README, gründliche
  Dokumentation und ein ausführliches Handbuch, Lizenz und die üblichen Projektdateien, auf Englisch und
  Deutsch, mit Englisch als Standard. Die Zielgruppe sind Entwickler: Juniors, Seniors und Architekten.
- Die Dokumentation erklärt professionelles Vibe Coding und warum es wichtig ist zu verstehen, was eine KI
  geliefert hat.
- Ein neues öffentliches Repository mit bereinigtem Stand und frischer Historie; das bestehende Repository bleibt
  privat als Archiv.
- Das ausführliche deutsche Entscheidungsprotokoll, Skizzen, Entwürfe und Notizen zu Probeläufen bleiben aus dem öffentlichen
  Teil heraus; dieses verdichtete Protokoll (englisch, mit dieser deutschen Fassung) tritt an ihre Stelle.
- Lizenz: Apache 2.0.
- Dokumentation als Markdown in `docs/en` und `docs/de`, und das Handbuch auch in der App mit derselben
  Umschaltung der Sprache.

**Verhalten**

- `README.md` (Englisch) und `README.de.md`, `LICENSE`, `NOTICE`, `SECURITY(.de).md`,
  `CONTRIBUTING(.de).md`, eine öffentliche `AGENTS.md`; `"license": "Apache-2.0"` in jedem Paket.
- Nutzerdokumentation in `docs/en` und `docs/de`; Entwicklungsdokumentation auf Englisch in
  `docs/en/engineering` und auf Deutsch in `docs/de/technik`; Beispielkataloge in `examples/catalogues`.
- Das Handbuch wird beim Bauen aus `docs/en/user-guide.md` und `docs/de/handbuch.md` gebündelt und
  über die obere Leiste („Handbuch“) und in der Desktop-App über das Menü „Hilfe“ geöffnet. Gelesen wird es von
  einem kleinen eigenen Leser von ainalyxr (`apps/ui/src/app/markdown.ts`) in einfache Daten und mit
  Templates dargestellt, nie als HTML. Anker scrollen innerhalb des Handbuchs; Webadressen und Links auf andere
  Dokumente werden nicht verfolgt und zeigen stattdessen ihr Ziel.

**Ausgelegt**

- Die Markdown-Teilmenge, der Leser und der Ort des Handbuchs in der Oberfläche wurden von
  dem Umsetzer gewählt. Es kam keine Abhängigkeit dazu.

## 72. Das TODO durchgegangen
2026-12-06

**Entscheidung**

- Roadmap und die frühere To-do-Liste werden eine Datei, `TODO.md`, neben diesem Protokoll. Der Maintainer ist
  ihre offenen Fragen und Ideen in einem Interview durchgegangen; die Antworten unten sind entschieden. Gebaut ist
  davon noch nichts.
- *Geklärte offene Fragen:*
  - Das Bild der Umgebung und der Katalog der Zielumgebung stehen mit ihrem Vergleich gegen den Code als Fakt ohne
    Urteil im Prüfbogen und im Bericht (offen in 26, 27 und seit dem 2026-12-05). Sie gehen nicht in die Prompts
    des Lagebilds („zwei Schichten“ bleibt, 28), legen aus der Zone des Projekts keinen Schutzbedarf nahe (27) und
    schalten nie einen Punkt ab (28).
  - Die Größe einer Einheit, die an ein Modell geht, und wie geschnitten wird (5), ist durch 60 und 62 geklärt.
  - Das Lesen in der Tiefe führt so zu einem Urteil (5): Ein Hinweis aus einem Kommentar lässt sich per Klick als
    Befund an einen Prüfpunkt übernehmen, mit geprüfter Fundstelle; das Urteil bleibt beim Nutzer.
  - Die einfachen Lagen (Vorschlag 3, 49) sind angenommen; die App nennt sie nicht mehr Vorschlag.
  - Ein Projekt übernimmt keine frühere Antwort auf S13 aus einem anderen Projekt (28).
  - Vorgabe, Stufe 2: Verhaltensaussagen lassen sich je Abschnitt als tragend kennzeichnen, jede bleibt einzeln
    änderbar; Widersprüche aus dem Lagebild stehen als Hinweis mit Fundstelle bei den betroffenen Aussagen, ohne
    Urteil, nichts wird zusammengeführt (68, 69).
  - Ein Pflichtpunkt lässt sich nicht abwählen (36); „nicht anwendbar“ und „Restrisiko akzeptiert“, jeweils mit
    Begründung, reichen.
  - Wer ein Restrisiko an einem Punkt der Umgebung annimmt, gehört zu Rollen und vier Augen; bis dahin der Nutzer
    (26).
  - Welche Regeln ein Katalog braucht, klärt sich mit dem Editor unten (26).
- *Richtigstellung zu 26 und 27:* Katalog und Bild sind nicht die Aussage des Betreibers. Sie sind die Angabe des
  Anwenders von ainalyxr, der sie in der App zeichnet und pflegt. Texte in der App und in 26 und 27 ändern sich
  entsprechend, und Punkte und Regeln bekommen wie das Bild einen Editor in der App.
- *Zum Bau beauftragt*, jeweils mit den Bedingungen in `TODO.md`:
  - die Frage zu einem Prüfpunkt bei großen Projekten in Gruppen von Quelldateien aufgeteilt;
  - SC1 nennt Paketdateien, die der Umfang ausschließt;
  - Rückfragen zu einem Kommentar oder einem Befund;
  - Ollama als weitere lokale Anbindung, zusammen mit einer Antwortform, die ein JSON-Schema festlegt, wo die
    Schnittstelle es unterstützt;
  - Befunde als Text, den man dem Agenten geben kann, der den Code geschrieben hat;
  - Prüfrunden mit Verlauf;
  - zwei Modelle unabhängig fragen und zeigen, wo sie voneinander abweichen;
  - der Schwerpunkt auf der Änderung zwischen zwei Ständen und ein Hinweis, wenn eine Änderung die Vorgabedateien
    berührt (beide mit dem Vergleich zweier Stände);
  - Befunde ohne Verlust zusammenführen;
  - Metriken ohne KI (mit den Parsern; Schwellen noch zu entscheiden);
  - fremde Projekte innerhalb eines Projekts erkennen;
  - ein exportiertes Paket importieren (offen: was geschieht, wenn es zum Projekt schon Daten gibt);
  - Dateien, die für einen Aufruf zu lang sind, nach den Symbolen des Language Servers teilen (mit den Language
    Servern);
  - Hinweise „Ungünstig“ im Kommentar einer Datei;
  - die Stationen eines Befunds, zusammen mit einem zweiten Aufruf, der ihn zu widerlegen versucht, und vier
    getrennt geführten Zuständen (Ausführung, Beleg, Bearbeitung, Entscheidung), die auch für Prüfrunden und die
    feste Form gelten;
  - eine feste Form für einen Befund;
  - eine Grenze für den Verbrauch je Lauf mit sauberem Anhalten und Fortsetzen, weil Gruppen, zwei Modelle und die
    feste Form die Aufrufe vervielfachen;
  - im Bild: Firewallregeln, Rechte, Benutzer und Betriebssysteme; Proxys als eigener Zustand; Ziele von
    Verbindungen, ohne KI aus der Konfiguration des Projekts gelesen (gelesen, nie gesendet).
- *Bleiben Ideen:* ein Katalog für die Vorgabe selbst (70), Teil 2 der Rahmen-Skizze (28), eine Quelle für bekannte
  Schwachstellen bei SC3 (36).
- *Bleiben offen:* wer den Test zu einer Entscheidungsfrage schreibt, plattformgebundene Behauptungen, wie der
  Umfang Dateien aufteilt und ob die Sandbox fremde Software starten darf (5, alle bis zur Sandbox); mehrere
  Zielumgebungen oder Positionen je Projekt (26, 27).

**Ausgelegt**

- Die Gruppierung der Antworten, die Formulierung der Bedingungen und welche Ideen mit welchem Auftrag zusammengehen
  (Stationen mit Widerlegen und den vier Zuständen, Ollama mit dem JSON-Schema, die Verbrauchsgrenze mit Gruppen und
  zwei Modellen) hat der Umsetzer vorgeschlagen; der Maintainer hat sie als Ganzes angenommen.
- Offen innerhalb der Aufträge: ob Hinweise „Ungünstig“, die kein Mangel sind, auch als Befund übernommen werden
  können, oder nur die Hinweise unter „Genauer ansehen“.

**Ersetzt/geändert durch**

- Die Sandbox und die offenen Fragen dazu entfallen: 73.
- Befunde als Text für den Agenten gebaut: 75.
- Die offene Frage zu Hinweisen „Ungünstig“ beantwortet und das Übernehmen eines Hinweises als Befund gebaut: 77.
- Die Grenze für den Verbrauch je Lauf gebaut: 89.
- Prüfpunkte in Gruppen von Quelldateien gebaut: 90.
- Rückfragen zu einem Kommentar oder einem Befund gebaut: 91.
- Prüfstände, Zuordnung und Behebung in 94 entschieden. Zuordnung und Behebung stehen noch aus.

## 73. Keine Ausführung, keine Sandbox
2026-12-06

**Entscheidung**

- ainalyxr führt keinen Code eines geprüften Projekts aus und stößt keine Ausführung an: kein Programm, kein
  Skript, keinen Build und keinen Test des Projekts, in keiner Umgebung.
- ainalyxr ist ein reines Code-Analyse-Werkzeug, das KI-Modelle benutzt.
- Die in 7 entschiedene Sandbox entfällt: kein Container, keine eigene VM, keine Tests, die ainalyxr startet. Mit ihr
  entfallen die Ja/Nein-Entscheidungsfrage, geklärt durch einen Test in der Sandbox (7), und die offenen Fragen dazu
  (5, 72): wer diesen Test schreibt und ob die Sandbox fremde Software aus einem Projekt starten darf.
- Auf die Frage, ob „stößt keine Ausführung an“ auch ainalyxrs eigene Werkzeuge meint, hat der Maintainer
  geantwortet: gemeint ist nichts aus dem Projekt. Git, nur lesend über `apps/service/src/git.ts`, und die
  KI-Clients bleiben.

**Verhalten**

- Am Gebauten ändert sich nichts: Vom geprüften Projekt wurde nie etwas ausgeführt. Texte sagen nicht mehr „noch
  keine Sandbox“; ein Beleg durch einen Test kommt von außerhalb von ainalyxr, oder der Punkt bleibt offen oder wird
  als Restrisiko angenommen.
- Die Bedrohungsannahme legt keine Stärke einer Sandbox mehr fest; sie bleibt für das, was sie sonst festlegt.

**Ausgelegt**

- Lesen ohne KI (Sichtung, Namenslisten, Abgleiche) bleibt Teil der Analyse; „reines Code-Analyse-Werkzeug“ ist
  gelesen als „liest und analysiert nur“, nicht als „nur über KI“.
- Weiter offen aus 5: wie plattformgebundene Behauptungen geprüft werden und wie der Umfang Dateien aufteilt; sie
  warten nicht mehr auf eine Sandbox.
- „Ausführung“ unter den vier Zuständen eines Befunds (72) ist gelesen als der Lauf einer Prüfung oder eines
  Aufrufs, nicht von Code.

## 74. Kleine Lücken ohne KI geschlossen
2026-12-06

**Entscheidung**

- Der Maintainer hat beauftragt, die beauftragten Punkte zu schließen, die keinen Modellaufruf brauchen: Projektdateien,
  die der Umfang ausschließt, bei SC1; fremde Projekte im Projekt als Hinweis; Bild, Katalog und ihr Vergleich im
  Prüfbogen und im Bericht; tragend je Abschnitt; Widersprüche aus dem Lagebild an den Aussagen der Vorgabe. Die
  eingebauten Lagen heißen nicht mehr Vorschlag (gebaut mit den Texten zu 73).

**Verhalten**

- *SC1 bis SC3 und S8.* Projektdateien, die nicht gelesen wurden, stehen als Fakt mit ihrer Stelle da: vom Umfang
  ausgeschlossen oder tiefer als zwei Ordner. Die Fremdpakete darin sind nicht mitgezählt. Der Umfang ändert sich nicht
  von selbst. Derselbe Satz steht bei der Grenze einer Zielumgebung.
- *Fremde Projekte.* Feste Merkmale, ohne KI, in jeder Tiefe unter der Wurzel: ein Ordner `node_modules`, oder ein
  Ordner mit eigener Lizenzdatei (`LICENSE`, `LICENCE`, `COPYING`, mit oder ohne Endung) und eigener Paketdatei
  nebeneinander. Nie die Wurzel, nie innerhalb eines erkannten Werkzeugs (29); was in einem anderen Fund liegt, wird
  nicht ein zweites Mal genannt. Im Fenster „Umfang“ mit Ort, Merkmal und Dateizahl, und mit einem Klick, der den
  Ordner ausschließt. Anders als ein Werkzeug wird er nie von selbst ausgeschlossen: Ein Paket des eigenen Projekts
  trägt dieselben Merkmale.
- *Prüfbogen.* Ein sechster Teil nach „Was nicht geprüft wurde“: die Zielumgebung. Ein Katalog mit Name, Fassung,
  Datei, Prüfsumme und Verantwortlichem, als Angabe des Anwenders; wie viele Punkte er verschärft und hinzufügt; das
  Bild in Zahlen, wo das Projekt steht, jede gelesene Art von Verbindung gegen die Wege, was hereinkommt, Wege, für die
  nichts gelesen wurde, und jede eigene Regel mit dem Gelesenen. Er schließt mit „ein Vergleich, kein Urteil“. Ohne
  Zielumgebung sagt er, dass keine festgelegt ist. Der Bericht zeigt den Prüfbogen und damit auch diesen Teil. Nichts
  davon geht an ein Modell, und aus einer Zone folgt kein Schutzbedarf.
- *Tragend je Abschnitt.* An der Überschrift eines Abschnitts der Zerlegung kennzeichnet ein Klick jede nicht
  gestrichene Verhaltensaussage dieses Abschnitts als tragend, oder keine. Jede Aussage bleibt einzeln änderbar. Ein
  Abschnitt ohne solche Aussage wird abgelehnt.
- *Widersprüche an den Aussagen.* Ein Widerspruch zwischen Vorgabedateien, den das Modell des Lagebilds nennt, steht an
  einer Aussage, wenn eine seiner Fundstellen die Datei der Aussage nennt und Zeilen, die die Zeilen der Aussage
  treffen; nie über Worte allein. Er ist als KI-Aussage gekennzeichnet, mit jeder Fundstelle und dem, was die Prüfung
  ohne KI dazu sagt, und ob sich die Datei seit dem Lagebild geändert hat. Ein Hinweis, kein Urteil; nichts wird
  zusammengeführt, und die Aussage bleibt, wie sie ist.

**Ausgelegt**

- „Projektdateien, die der Umfang ausschließt“ umfasst auch Dateien tiefer als zwei Ordner, weil auch sie nicht
  gelesen werden; beide werden getrennt genannt.
- Die Merkmale eines fremden Projekts sind so gelesen, wie das TODO sie nennt; eine Lizenzdatei allein oder eine
  Paketdatei allein ist kein Merkmal.
- Der Teil zur Zielumgebung steht nach den Teilen aus 35 statt zwischen ihnen, damit deren Reihenfolge bleibt, wie
  entschieden.
- Für einen Widerspruch gelten die Zeilen der Aussage aus der Zerlegung; hat sich die Datei seit dem Lagebild geändert,
  sagt der Hinweis das, statt die Stellen zu verschieben.

## 75. Befunde als Text für den Agenten
2026-12-06

**Entscheidung**

- Der Maintainer hat beauftragt, den beauftragten Punkt „Befunde als Text, den man dem Agenten geben kann, der den
  Code geschrieben hat“ (72) zu bauen: nur per Klick des Nutzers; welche Befunde und Urteile mitgehen; keine
  Geheimnisse im Text.

**Verhalten**

- Auf der Seite „Abschluss“ steht unter „Befunde an den Agenten geben“ jeder Befund mit Nummer, Punkt, Urteil, Text
  und Stellen. Vorab angehakt sind die der neuesten Antworten, die stimmen, offen sind oder einen Test brauchen, wie im
  Prüfbogen; der Nutzer hakt an und ab. „Meine Urteile mitgeben“ ist vorab aus.
- „Text zeigen“ baut den Text im Dienst und zeigt ihn; „In die Zwischenablage“ kopiert genau das Gezeigte. Eine
  Änderung der Auswahl nimmt den gezeigten Text weg; ein Text zu einer Auswahl, die sich inzwischen geändert hat, wird
  nie gezeigt.
- Der Text: der Stand der Dateien; dass jeder Befund die Aussage einer KI ist, am Code zu prüfen, und dass nur zu
  ändern ist, was ein Befund nennt; je Befund Nummer, Punkt und Frage, sein Text, die Stellen als Pfad und Zeilen,
  auf Wunsch die Urteile, und ein Hinweis, wenn sich eine Datei seit der Antwort geändert hat. Er schließt mit dem,
  was nicht mitgegeben wurde.
- Stellen gehen als Pfad und Zeilen mit, nie als Zitat aus dem Code, wie bei den Arbeitsanweisungen (45). Die
  Begründungen des Prüfers gehen nicht mit.
- Der Block jedes Befunds wird mit den Geheimnismustern des Dienstes geprüft. Ein Block mit Treffer wird ganz
  zurückgehalten und mit dem Muster genannt, im Text und darüber; nichts wird aus ihm herausgeschnitten.
- Nichts wird gespeichert, nichts gesendet; der Dienst schreibt dafür keine Datei.

**Ausgelegt**

- „Welche Befunde und Urteile mitgehen“ ist gelesen als Auswahl je Befund und ein Schalter für die Urteile;
  Begründungen gehen nie mit, weil sie nennen können, was der Prüfer über den Code hinaus weiß.
- „Keine Geheimnisse“ ist gelesen als: gar keine Zitate aus dem Code, und die Geheimnismuster über das, was mitgeht.
  Ein Treffer hält den Befund zurück, statt ihn zu maskieren, weil ein maskierter Text noch zu viel sagen könnte.
- Der Ort ist die Seite „Abschluss“, neben dem Prüfbogen.

## 76. Obere Leiste in zwei Zeilen; Logo auf der Startseite und in „Über“
2026-12-06

**Entscheidung**

- Dem Maintainer gefiel die obere Leiste nicht: Bei 1920 × 1080 darf darin nichts umbrechen. Mit offenem Projekt
  braucht die Leiste kein Logo, kein Pfadfeld, kein „Öffnen“ und kein „Zuletzt geöffnet“; das Wurzelverzeichnis
  genügt, sein Pfad zeigt sich beim Überfahren mit der Maus. Prompts, Handbuch, Bericht und Einstellungen werden
  Icons. Die zweite Zeile trägt nur den Ablauf der Prüfung, größer und nicht als Pseudo-Knöpfe. Das Logo steht
  angemessen groß auf der Startseite, wo ein Projekt gewählt wird, und in „Über ainalyxr“.
- Auf die gestellten Fragen entschied der Maintainer: Bericht ab dem Lagebild; ein eigener Dialog „Über“; die Zeile
  „Geprüft für … · Bedrohungsannahme …“ in die erste Zeile neben den Projektnamen; die Texte der Leiste „Nächster
  Schritt“ so gekürzt, dass sie bei 1920 Breite in eine Zeile passen.

**Verhalten**

- *Zeile 1:* der Name des Projektordners (der letzte Ordner der Wurzel, auch bei Windows-Pfaden), der ganze Pfad in
  seinem Titel; daneben, wofür geprüft wird, und die Bedrohungsannahme mit „ändern“ (oder „festlegen“, solange offen
  wie bisher markiert); rechts Icons für Prompts, Handbuch und Bericht, im Browser auch für Einstellungen und Über,
  jedes mit seinem Namen als Titel und Beschriftung; dann „Schließen“. Die Zeile bricht nicht um; ein zu langer
  Rahmentext wird mit „…“ gekürzt und steht ganz im Titel.
- *Zeile 2:* nur die Schritte, als Text in 15 px, getrennt durch „›“; ein Haken für einen erledigten Schritt, der
  Schritt, an dem man steht, in der Akzentfarbe unterstrichen, ein veralteter Schritt in der Warnfarbe; Zusätze wie
  „(veraltet)“ bleiben.
- *Ohne Projekt:* Die Leiste trägt nur die Icons. Die Startseite zeigt das Logo in 64 px, das Pfadfeld mit
  „Ordner …“ (Desktop) und „Öffnen“, darunter „Zuletzt geöffnet“. Während ein Verzeichnis gelesen wird, steht dort
  „Abbrechen“.
- *Bericht:* Das Icon ist ausgegraut, bis es ein Lagebild gibt; sein Titel sagt, dass vorher kaum mehr im Bericht
  stünde als das, was ohne KI gelesen wurde. Die Seite „Abschluss“ und die Leiste „Nächster Schritt“ behalten ihren
  Weg zum Bericht. Der Dienst ist unverändert.
- *Über ainalyxr:* ein Dialog der Seite mit Logo, Version (dieselbe wie in package.json, ein Test hält beide
  zusammen), einem Satz dazu, was ainalyxr tut, und der Lizenz. In der Desktop-App öffnet ihn das Menü: unter macOS
  im App-Menü, sonst unter „Hilfe“; das Systemfenster wird nicht mehr verwendet, weil es die Wortmarke nicht zeigen
  kann.
- *Fenstertitel:* „‹Projekt› – ainalyxr“ mit offenem Projekt, „ainalyxr“ ohne; das Desktop-Fenster übernimmt ihn
  von der Seite.
- *Nächster Schritt:* Der Text nutzt die ganze Breite (die Grenze von 120 Zeichen ist weg); die festen Teile der
  langen Texte sind in beiden Sprachen gekürzt. Wo ein Text Veränderliches trägt (Dateinamen, die Frage eines
  Prüfpunkts, Gründe für „veraltet“), kann er weiter umbrechen; abgeschnitten wird nichts.
- Die Icons sind als SVG-Umrisse im Code gezeichnet; keine neue Abhängigkeit.

**Ausgelegt**

- „1920 × 1080“ ist gelesen als CSS-Pixel bei 100 % Zoom; im Browser bei 1920 Breite gemessen, bleiben beide
  Zeilen und die Leiste „Nächster Schritt“ eines echten Projekts eine Zeile hoch.
- Welche Sätze wie gekürzt sind: Die Wege aus einer Regel, die nicht hält, stehen als Liste („GD0 in Aussagen
  zerlegen und annehmen; anders urteilen; Restrisiko annehmen“); „darf nicht jederzeit unter Abschluss“ bleibt der
  Seite „Abschluss“ überlassen, zu der die Leiste führt; eine laufende Frage wird ohne „zu Prüfpunkten“ gezählt.
- „Schließen“ bleibt ein Wort, kein Icon, weil es die Arbeit am Projekt beendet.

## 77. Ein Hinweis aus einem Dateikommentar als Befund übernommen
2026-12-06

**Entscheidung**

- Der Maintainer beantwortete die offene Frage aus 72: Als Befund übernehmen lassen sich nur Hinweise unter
  „Genauer ansehen“ im Kommentar einer Datei, keine Hinweise „Ungünstig“. Diese sind kein Mangel.
- Der Maintainer nahm die Lesart des Umsetzers zum Auftrag „einen Hinweis aus einem Kommentar per Klick als Befund
  an einen Prüfpunkt übernehmen“ an und ließ ihn bauen.

**Verhalten**

- Im Fenster „Zur Datei“ bekommt jeder Eintrag unter „Genauer ansehen“ „Als Befund übernehmen …“, sobald die
  Einstufung festgelegt ist. Den Prüfpunkt wählt der Nutzer aus denen der Einstufung; ainalyxr schlägt keinen vor.
- Nur mit geprüfter Fundstelle: Das Zitat des Eintrags steht an seiner Zeile oder bis drei Zeilen daneben. Einträge
  ohne Zitat oder mit einem Zitat, das dort nicht steht, sagen, dass sie sich nicht übernehmen lassen. Nur aus einem
  Kommentar der Datei, wie sie jetzt ist; der Dienst liest den Eintrag aus dem gespeicherten Kommentar, das Fenster
  schickt nur Datei, Stelle in der Liste und Punkt.
- Der Befund übernimmt den Text des Modells unverändert und ist eine KI-Aussage; seine Fundstelle ist Zeile und
  Zitat des Eintrags. Er bekommt die nächste Nummer B‑n, steht „offen“ und trägt seine Herkunft: den Hash der Datei
  beim Kommentar, die Zeit des Kommentars und die Stelle des Eintrags in seiner Liste. Derselbe Eintrag desselben
  Kommentars geht an denselben Punkt einmal; erkannt wird das an dieser Herkunft, nie am Wortlaut.
- Ein übernommener Befund gehört zu keiner Antwort: Eine neue Antwort auf den Punkt nimmt ihn nicht weg, und er ist
  nie „aus einer früheren Antwort“. Veraltet ist er, sobald sich seine Datei seit dem Kommentar geändert hat;
  zurückgesetzt wird nichts.
- Solange er offen ist, kann der Nutzer ihn zurücknehmen; ein geurteilter geht zuerst auf „offen“. Befunde aus
  Antworten lassen sich nicht zurücknehmen.
- Prüfpunktseite, Prüfbogen, Bericht und „Befunde an den Agenten geben“ nennen seine Herkunft. Ein Urteil „stimmt“
  macht den Punkt „nicht erfüllt“, wie bei jedem Befund.
- Kein Modellaufruf. Die gespeicherte Prüfungsdatei liest die Herkunft zurück und lehnt eine fehlerhafte ganz ab.

**Ausgelegt**

- Die Herkunft steht als Text da („aus dem Kommentar zu ‹Datei› übernommen, von Ihnen diesem Punkt zugeordnet“),
  nicht als eigene Marke; der Befund behält die Marke der KI-Aussage.
- „Zurücknehmen“ gibt es nur, solange er offen ist, damit nie ein Urteil mit seinem Befund verschwindet.

## 78. Vorgabedateien sind Markdown; zerlegt wird die Vorgabe nur per KI
2026-12-06

**Entscheidung**

- Der Maintainer, mit Blick auf „Vorgabe zerlegen und annehmen“: Es geht darum, die Dateien zu analysieren, die
  einen Agenten steuern, und später zu ermitteln, ob der Agent umgesetzt hat, was darin steht. Eine Paketdatei wie
  `pyproject.toml` ist keine solche Datei; Markdown reicht. Zerlegen ohne KI ist fragwürdig: Was eine Vorgabe
  verlangt, ist gerade die Stelle, an der die KI am meisten zählt.
- Vorgabedateien sind `README.md`, `AGENTS.md`, `CLAUDE.md`, `SPEC.md` und `STATUS.md` im Wurzelverzeichnis.
  `pyproject.toml` und `package.json` fallen heraus. Weitere Namen lassen sich später einzeln ergänzen.
- „Ohne KI vorschlagen“ entfällt. Aussagen schlägt nur ein Modell vor, auf Klick des Nutzers, mit der Frage vor dem
  Aufruf. Aussagen, die eine frühere Fassung ohne KI vorgeschlagen hat, bleiben lesbar und markiert, bis ihre Datei
  neu zerlegt wird.

**Verhalten**

- `pyproject.toml` und `package.json` im Wurzelverzeichnis sind gewöhnliche Textdateien. Sie gehen nicht mehr als
  Vorgabe mit dem Lagebild mit und sind nur im Umfang, wenn ihre Endung eingeschaltet ist. Die Fremdpakete, die sie
  nennen, werden wie bisher gelesen, getrennt von der Vorgabe (SC1, S8).
- Die Seite zum Zerlegen bietet nur noch „KI fragen …“, für alle Dateien oder eine; Schätzung und Prompt stehen wie
  bisher daneben. Der Dienst lehnt die frühere Änderung `propose` als unbekannt ab.
- Gespeicherte Aussagen mit `by: "ohne-ki"` werden gelesen und mit der Marke „ohne KI, frühere Fassung“ gezeigt; ein
  Hinweis über den Aussagen zählt sie. Annehmen lassen sie sich weiterhin; eine neue Zerlegung ihrer Datei durch die
  KI ersetzt sie, wie jede neue Zerlegung.
- Eine Annahme, die auf `pyproject.toml` oder `package.json` ruht, ist veraltet, wie bei jeder geänderten
  Vorgabedatei; nichts wird zurückgesetzt.
- Diese Änderung macht keinen Aufruf an ein Modell.

**Ausgelegt**

- Die Marke alter Aussagen nennt sie „frühere Fassung“, damit klar ist, dass heute kein solcher Vorschlag entsteht;
  vom Annehmen sind sie nicht ausgeschlossen, weil die Antwort des Nutzers nur verlangte, dass sie lesbar und markiert
  bleiben.
- Eine Vorgabedatei, die allein nicht in einen Aufruf passt, lässt sich gar nicht mehr zerlegen (69 sagte: nur ohne
  KI). Sie lässt sich mit Begründung aus dem Maßstab nehmen, oder das Restrisiko von GD0 wird angenommen.

**Ersetzt/geändert durch**

- Geändert durch 83: Jede Markdown-Datei im Wurzelordner ist Kandidat von GD0; die Namen sind ein Hinweis, nicht die Liste.
- Geändert durch 86: Sobald GD0 entschieden ist, sind die behaltenen Dateien die Vorgabe; die Namen gehen nur mit, solange es offen ist.

## 79. Der Verbrauch des Projekts in der Statusleiste
2026-12-06

**Entscheidung**

- Der Maintainer fragte, ob die Gesamtsumme an Tokens des Projekts irgendwo angezeigt wird. Sie stand nur im Bericht
  (59), und seit 76 gibt es den Bericht erst ab dem Lagebild. Aus dem Vorschlag des Umsetzers wählte der Maintainer: eine
  Zelle in der Statusleiste (A) und die Einzelheiten im Fenster „Analysen“ (B). Nicht gewählt: eine Zeile in der Frage
  vor einem Aufruf und eine Zeile je Projekt in „Zuletzt geöffnet“.

**Verhalten**

- Der Dienst legt dieselben Summen wie für den Bericht in die Zusammenfassung (`usage`). Sie werden gelesen, wenn die
  Zusammenfassung gelesen wird, also auch nach jedem beendeten Aufruf.
- Die Statusleiste zeigt, sobald ein Projekt offen ist, „Tokens: … / …“ (Eingabe, dann Ausgabe), gerundet wie die
  Schätzungen; vor dem ersten Aufruf „Tokens: noch kein Aufruf“. Ihr Titel nennt die genauen Zahlen und sagt, dass nichts davon
  geschätzt ist. Aufrufe, deren Verbrauch nicht bekannt ist, werden in der Zelle und im Titel genannt, nie als null
  gezählt.
- Ein Klick auf die Zelle öffnet und schließt das Fenster „Analysen“. Oben steht dort der Abschnitt „Verbrauch an
  Tokens“ des Berichts mit denselben Texten: Summe, je Modell, Ausgänge, was nachgetragen ist und seit wann einzeln
  gezählt wird, und dass die Zahlen für das ganze Projekt gelten, nicht nur seit dem Start der App.
- Die Zahl ist eine Auskunft. Sie setzt keine Grenze und hält nichts auf; die Grenze je Lauf bleibt ein eigener Eintrag
  im TODO.
- Die Zelle des Kontingents nennt die Zeit der Angabe nicht mehr selbst, sondern in ihrem Titel („Stand …“). So passt
  die Statusleiste bei 1920 Pixeln Breite auch im vollsten Fall (Git-Stand mit Änderungen, zwei Fenster des Kontingents,
  Einstufung, Prüfung, Widersprüche); entschieden vom Maintainer nach einer Messung des Umsetzers.
- Kein Aufruf an ein Modell.

**Ausgelegt**

- Die Zelle steht bei den Auskünften links, neben KI und Kontingent, nicht bei den Zählern der Prüfung rechts. Sie ist
  so kurz wie möglich gehalten; „hinein“ und „heraus“ stehen im Titel. Nur wenn zusätzlich Aufrufe mit unbekanntem
  Verbrauch genannt werden, kann der vollste Fall bei 1920 Pixeln noch knapp gekürzt werden.
- Der Bericht behält sein eigenes Markup; das Fenster nutzt seine Texte und dieselbe Benennung der Modelle, damit beide
  nichts Verschiedenes sagen können.

## 80. Die Zerlegung der Vorgabe gebündelt nach Art; was den Nutzer braucht, steht oben
2026-12-06

**Entscheidung**

- Der Maintainer, nach zwei Zerlegungen durch die KI an einem echten Projekt: Die Liste der Aussagen ist nicht zu
  verstehen, die Arten müssen schon in der Vorbelegung gebündelt sein, was offen ist, gehört nach oben, und „Zitat steht
  dort nicht“ sagt nicht, was zu tun ist. Er fragte, wofür die Art da ist. Der Maintainer nahm den Vorschlag des Umsetzers
  an und beauftragte alles:
  1. Zwei Fehler beheben: Eine aus dem Maßstab genommene Datei ging weiter an die KI und zählte in der Schätzung; ihre
     Aussagen blieben in der Liste.
  2. „Zu klären“ oben, mit dem, was sich tun lässt.
  3. Aussagen gebündelt nach Art, eine Zeile je Aussage, Einzelheiten auf Klick.
  4. Die Art für eine ganze Art auf einmal ändern.
- Ein Zitat der Zeile zuzuordnen, an der es wörtlich steht, ist die Zuordnung des Nutzers und wird als solche gespeichert;
  die Antwort des Modells bleibt unverändert. Der Umsetzer las das als vereinbar mit „nie eine Antwort reparieren“, weil
  der Nutzer entscheidet und nicht ainalyxr; der Maintainer nahm den Vorschlag mit diesem Punkt an.

**Verhalten**

- Eine Datei außerhalb des Maßstabs geht bei einer Zerlegung nicht mit, zählt nicht in der Schätzung und lässt sich nicht
  allein zerlegen; der Dienst lehnt das mit Grund ab. Ihre Aussagen und die einer Datei, die keine Vorgabedatei mehr ist
  (78), sind `inStandard: false` markiert, zählen nicht und stehen nur als eine Zeile je Datei da.
- „Zu klären“ steht oben, solange die Vorgabe nicht angenommen ist: jede Aussage im Maßstab, deren Zitat nicht an den
  genannten Zeilen steht, und die übrigen Hindernisse. Steht das Zitat wörtlich an einer anderen Zeile derselben Datei,
  bindet „Zeile … zuordnen“ es dorthin (`placeNow`); angenommen wird nur diese Zeile. Die Zeilen des Modells bleiben
  gespeichert und sichtbar, die Zuordnung lässt sich zurücknehmen. Steht es nirgends: streichen oder die Datei neu
  zerlegen. Die Texte sagen, was geschehen ist („Die KI nennt Zeile …; wörtlich steht er in Zeile …“).
- Die Aussagen stehen gebündelt nach Art, jede Art anfangs zugeklappt, mit Zahl, Pflicht, tragend und gestrichen. Darüber
  sagt ein Satz, was die Art entscheidet. Aufgeklappt hat jede Aussage eine Zeile (Kennung, Fundstelle, Anfang des Zitats,
  Marken); ein Klick zeigt Zitat und Änderungen. Abschnittsüberschriften und „tragend je Abschnitt“ (74) bleiben in der
  Gruppe Verhalten.
- „alle als …“ ändert jede nicht gestrichene Aussage einer Art im Maßstab; fällt dadurch Pflicht weg, braucht es eine
  Begründung für alle. Jede Aussage behält ihre vorgeschlagene Art und bleibt einzeln änderbar.
- Kein Aufruf an ein Modell.

**Ausgelegt**

- Die Arten sind anfangs auch bei wenigen Aussagen zugeklappt, damit die Seite jedes Mal dieselbe Form hat.
- Dasselbe Zitat lässt sich in „Zu klären“ oder an seiner Zeile in der Gruppe streichen; beides ist dieselbe Änderung.
- Die Wendung „Zitat steht dort nicht“ im Lagebild und an Prüfpunkten gehört nicht zu dieser Entscheidung.

**Ersetzt/geändert durch**

- Geändert durch 83: Das Zuordnen bindet an die Zeilen, in denen der Auszug steht, auch über Zeilenumbrüche, vereinigt
  mit dem Bereich des Modells, wo beide sich überschneiden.

## 81. Wo Sie stehen: eine Seite, die beim Wiederöffnen eines Projekts zuerst erscheint
2026-12-06

**Entscheidung**

- Der Maintainer: Öffnet man ein Projekt wieder, kann man überall hin; gewünscht ist ein Helfer der Art „Was soll
  ich als Nächstes machen?“ oder „Wo soll ich hin und was machen?“. Von zwei Lesarten des Umsetzers (eine Seite „Wo
  Sie stehen“ beim Öffnen oder eine Leiste, die genauer führt) wählte der Maintainer die Seite beim Öffnen.

**Verhalten**

- Eine Seite „Wo Sie stehen“ mit eigenem Reiter vor „Rahmen“. Beim Öffnen eines Projekts erscheint sie zuerst; nur
  ein Rahmen, der noch nicht steht, kommt weiter zuerst (28). Über ihren Reiter ist sie jederzeit zu erreichen.
- Sie zeigt von oben nach unten:
  - *Seit dem letzten Öffnen*: die Dateien, die sich geändert haben, neu sind oder nicht mehr gelesen werden
    (entfernt oder nicht lesbar), seit das Projekt zuletzt geöffnet wurde; je Art höchstens acht mit Namen, der
    Rest gezählt. Gab es nichts zum Vergleichen, sagt sie das; das ist nie „nichts geändert“.
  - *Die Schritte*, jeder mit dem, was die Zeile der Schritte über ihn sagt, und einem Weg zu seiner Seite.
  - *Veraltet*: was auf geänderten Dateien ruht (das Lagebild, eine wieder offene Einstufung, Urteile, eine
    angenommene Zerlegung, eine Entscheidung). Ergebnisse bleiben an die Hashes ihrer Dateien gebunden; der
    Vergleich mit dem letzten Öffnen entscheidet nichts über sie.
  - *Für die Freigaberegel fehlt noch*: sobald die Einstufung festgelegt ist, die offenen Pflichtpunkte in der
    Reihenfolge der Leiste (55), jeder mit dem, was ihm fehlt („noch ohne Urteil“, ein Urteil auf einer geänderten
    Datei; bei GD0, ob die Vorgabe zu zerlegen, zu klären oder anzunehmen ist), dann Punkte, die die Regel als
    geurteilt aufhalten, dann die Entscheidung, sobald die Regel hält. Davor sagt sie, dass die Leiste Schritt für
    Schritt führt.
  - *Angebote, keine Pflicht*: offene informierende Punkte und Dateien, die einen genaueren Blick lohnen (23), ohne
    Zählung bis zur Vollständigkeit.
- Jede Zeile führt auf die Seite, auf der der Nutzer handelt. Nichts auf der Seite startet einen Aufruf, urteilt
  oder entscheidet. Der nächste Schritt bleibt in der Leiste; die Seite wiederholt ihn nicht.
- Bei jedem Öffnen hält der Dienst den SHA-256 jeder gelesenen Datei in `besuch.json` im Ordner von ainalyxr zum
  Projekt fest und vergleicht mit dem zuvor festgehaltenen. Geschrieben wird nur dieser Ordner.

**Ausgelegt**

- „Seit dem letzten Öffnen“ zählt ab dem letzten Öffnen über den Dienst, auch desselben Verzeichnisses; ein neues
  Laden der Seite vergleicht nichts neu.
- Der Reiter heißt „Stand“, die Überschrift der Seite „Wo Sie stehen“.

## 82. „Sichtung starten“ im Kasten auf der Startseite
2026-12-06

**Entscheidung**

- Der Maintainer: Der Satz „Gestartet wird oben in der Leiste „Nächster Schritt““ im Kasten „Sichtung“ ist faktisch
  falsch; weiter geht es mit „Sichtung starten“. Von zwei Wegen des Umsetzers (der Knopf in den Kasten oder ein Satz,
  der zur Lage passt) wählte der Maintainer den Knopf im Kasten.

**Verhalten**

- Der Kasten „Sichtung“ auf der Startseite hat den Knopf „Sichtung starten“; der Satz über die Leiste ist weg. Die
  Leiste bietet sie weiter auch an. Beides führt zur Frage vor dem Aufruf; ein Klick allein sendet nichts.
- Der Knopf ist gesperrt, solange der Rahmen nicht steht (28), mit „Geht, sobald der Rahmen steht.“, und während
  eine Sichtung läuft. Dasselbe gilt für den Knopf im Kasten nach einem Lagebild ohne Sichtung.

**Ausgelegt**

- Falsch war der Satz immer dann, wenn die Leiste etwas anderes anbot, etwa „Zum Rahmen“, solange der Rahmen nicht
  stand. Das lockert Entscheidung 23 für die Sichtung: Ein Knopf, der die Prüfung weiterbringt, steht auch im Kasten.

## 83. Welche Markdown-Dateien den Bau steuern; Anforderungen statt Zitate
2026-12-06

**Entscheidung**

- Der Maintainer beim Blick auf GD0 nach einer Zerlegung durch die KI an einem echten Projekt: Die Zerlegung nimmt
  die Markdown-Dateien Zeile für Zeile auseinander, ohne ihren Sinn aufzunehmen; eine Anforderung über vier Zeilen
  wurde auf zwei gekürzt, und „Satz steht nirgends wörtlich in der Datei“ hieß es zu einem Satz, der dort steht, nur
  über einen Zeilenumbruch. Der Prompt geht am Thema vorbei.
- Zuerst ist zu ermitteln, welche Dateien den Bau überhaupt steuern. Jede Markdown-Datei im Wurzelordner ist Kandidat;
  bekannte Namen wie `AGENTS.md`, `CLAUDE.md`, `SPEC.md` oder `TESTING.md` sind ein Hinweis, nicht die Entscheidung.
  Andere Dateien sind mit einer KI zu bewerten: Protokoll, Todo, Vision oder Roadmap, Status oder was auch immer. Nur
  die Dateien, die am Bau beteiligt sind, werden dann zerlegt.
- Von den Wegen des Umsetzers wählte der Maintainer: Die Einordnung ist ein eigener kleiner Aufruf bei GD0; die
  Zerlegung fragt nach Anforderungen in eigenen Worten der KI, je mit dem Zeilenbereich, auf dem sie beruht, und einem
  kurzen wörtlichen Auszug, der in diesem Bereich geprüft wird. Das ändert die Regel aus 68 und 69, dass Aussagen
  wörtlich zitiert und nicht umformuliert werden.
- Der Fehler bei Zitaten über hart umbrochene Zeilen wird behoben.

**Verhalten**

- Kandidaten von GD0 sind alle Markdown-Dateien (`.md`, `.markdown`) im Wurzelordner, die sich als Text lesen ließen,
  gleich was der Umfang ankreuzt. Jede braucht die Entscheidung des Nutzers: als Vorgabe behalten, oder mit Begründung
  herausgenommen. Eine Datei ohne Entscheidung wird nicht zerlegt, ihre Aussagen zählen nicht, und sie hält das
  Annehmen auf.
- „KI einordnen lassen …“ fragt ein Modell, auf Klick des Nutzers und nach der Frage mit Schätzung und Prompt (der
  neunte Prompt, „sort“), welche dieser Dateien den Bau steuern. Mit gehen nur diese Dateien, je bis 6000 Byte, an
  einer Zeile gekürzt; der Prompt sagt, wo. Ein bekannter Name steht im Prompt als Hinweis. Antwortform `dateien` mit
  `datei`, `rolle` (`anweisung`, `spezifikation`, `test`, `plan`, `protokoll`, `todo`, `status`, `beschreibung`,
  `sonst`), `steuert` und `grund`, dazu `nicht_gesehen`. Jede gesendete Datei genau einmal; sonst wird die Antwort
  ganz verworfen.
- Die Einordnung steht an jeder Datei als Aussage der KI, mit Rolle, „steuert“ oder „steuert nicht“, Begründung und
  ob nur der Anfang gesehen wurde. Sie ist an die Hashes der Dateien gebunden; eine geänderte Datei macht ihre Zeile
  veraltet. Eine neue Einordnung ersetzt die alte; die Entscheidungen des Nutzers bleiben.
- „Einordnung der KI übernehmen“ entscheidet jede Datei ohne Entscheidung, deren Zeile nicht veraltet ist: Eine
  steuernde Datei wird behalten, jede andere mit einer Begründung herausgenommen, die Rolle und Begründung der KI als
  solche nennt. Schon entschiedene Dateien bleiben, wie sie sind. Jede Datei lässt sich einzeln behalten, herausnehmen
  oder wieder auf offen setzen.
- Die Zerlegung sendet nur behaltene Dateien. Ihre Antwortform bekommt `anforderung`: die Anforderung in Worten des
  Modells, ein Satz. `zeilen` ist der ganze Bereich, auf dem sie beruht, `zitat` ein kurzer Auszug daraus, höchstens
  200 Zeichen, der über einen Zeilenumbruch reichen darf. Eine Antwort ohne Anforderung wird ganz verworfen. Frühere
  Aussagen ohne Anforderung bleiben lesbar und zeigen nur das Zitat.
- Bei GD0 zeigt jede Aussage die Anforderung, als Aussage der KI gekennzeichnet, und darunter den Auszug als Beleg.
- Ein Zitat wird jetzt auch über hart umbrochene Zeilen gesucht. Steht es in der Datei, aber nicht an den genannten
  Zeilen, nennt „Zu klären“ die Zeilen, in denen es steht; „Zeile … zuordnen“ bindet die Aussage dorthin, vereinigt
  mit dem Bereich des Modells, wo beide sich überschneiden, damit ein zu kurz genannter Bereich verlängert und nicht
  auf den Auszug gekürzt wird. „Steht nirgends“ heißt es nur, wenn der Auszug nirgends in der Datei steht, auch nicht
  über Zeilenumbrüche hinweg.
- Die Seite „Wo Sie stehen“ und die Leiste nennen bei GD0 zuerst eine nicht eingeordnete Datei. Der Bericht nennt eine
  solche Datei „nicht eingeordnet“ und führt die Einordnung als eigenen Aufruf.
- Diese Änderung löst keinen Aufruf eines Modells aus.

**Ausgelegt**

- Die Anforderung in Worten des Modells ist eine Behauptung. Der Prüfpunkt behält den wörtlichen Auszug als Text und
  Fakt; die Anforderung steht daneben, die Prüffrage bleibt wie bisher.
- Der Prompt verlangt höchstens 200 Zeichen Auszug und 300 Zeichen Anforderung; übernommen werden bis 300 und 500,
  damit ein langer Auszug nicht eine ganze Antwort kostet. Das sind Grenzen der Form, keine Ausbesserung.
- Lagebild, Sichtung und Prüfpunkt-Prompts nehmen die Vorgabedateien aus 78 weiter nach Namen; welche davon bei GD0
  behalten ist, ändert nicht, was sie senden.
- Vor dieser Änderung zerlegte Projekte haben noch keine Entscheidungen: Ihre Dateien sind offen, und das Annehmen
  wartet, bis jede entschieden ist.

**Ersetzt/geändert durch**

- Geändert durch 86: Lagebild, Sichtung und Prüfpunkt-Prompts senden die bei GD0 behaltenen Dateien, nicht mehr die Namen.

## 84. Prüfpunkte in Runden fragen
2026-12-06

**Entscheidung**

- Der Maintainer: Bei den Prüfpunkten wird vieles doppelt und dreifach gefragt. Auf die Frage, ob sich Verschiedenes
  in einem Aufwasch fragen lässt, nannte der Umsetzer zwei Ursachen: Jede Frage schickt die ganze Vorgabe und allen
  Code im Umfang erneut, und Punkte verschiedener Gruppen schauen auf dieselben Stellen (CX2, DF1 und MA2 auf die
  Verbindungen nach draußen; MI3 und LY2 auf die Schnittstellen; DS2, DF2 und SE3 auf die Geheimnisse; UB3 und jeder
  Ausschluss der Vorgabe). Von vier angebotenen Wegen (Runden nach Thema, Aussagen der Vorgabe zum festen Punkt, der
  dasselbe fragt, den Katalog straffen, zuerst eine Bestandsliste) wählte der Maintainer die ersten beiden. Der Katalog
  bleibt, wie er ist.
- Die Lesart des Umsetzers, bestätigt: Ein Klick fragt eine Runde; Vorgabe und Code gehen einmal mit; jeder Punkt
  behält seine eigene Antwort, Abweichung und Befunde; Urteile, Pflicht und Regel ändern sich nicht. Verhaltens- und
  sonstige Aussagen der Vorgabe bekommen eine Runde je Vorgabedatei; eine Runde fragt die Punkte ohne aktuelle
  Antwort, „neu fragen“ alle; die Einzelfrage bleibt und ersetzt die Gruppenfrage; der Prompt bekommt einen Satz zu
  einer Abweichung, die mehrere Punkte betrifft; MI2 und SC2 stehen in keiner Runde.

**Verhalten**

- Die Runden der festen Punkte (`ROUND_POINTS` in `review.ts`):

  | Runde | Punkte |
  | --- | --- |
  | Nach draußen | CX2, DF1, DF3, MA2, RE1, RE4, SE1, SE2, SE4 |
  | Geheimnisse und Daten | DS1, DS2, DS3, DF2, SE3 |
  | Bauplan | MA1, MI1, MI3, LY1, LY2, NA1, NA3 |
  | Fehler und Ablauf | RE2, RE3, RE5 |
  | Abgleich mit der Vorgabe | UB1, UB2, UB3, TE1, TE2, SC1 |

- Angenommene Aussagen der Vorgabe gehen zu den festen Punkten, die dasselbe fragen: ein Ausschluss und ein Test zu
  „Abgleich mit der Vorgabe“, Sicherheit zu „Geheimnisse und Daten“. Verhaltens- und sonstige Aussagen bilden eine
  Runde je Vorgabedatei („Vorgabe AGENTS.md“). Die Punkte der Zielumgebung (EN, SN) bilden die Runde „Zielumgebung“.
- In keiner Runde: die Punkte, zu denen kein Modell gefragt wird (GD0, CX1, NA2, SC3, TE3), und MI2 und SC2, die
  ainalyxr selbst liest; sie lassen sich weiter einzeln fragen.
- Die Seite der Prüfpunkte nennt die Runden über den Gruppen, jede mit ihren Punkten. „Fragen“ fragt die Punkte der
  Runde ohne Antwort für die Dateien, wie sie jetzt sind. Passen sie nach der Schätzung nicht in einen Aufruf des
  gewählten Modells, werden sie der Reihe nach in gleich große Teile geschnitten („Teil 1/2 fragen“); jeder Teil ist
  ein eigener Aufruf mit Frage, Schätzung und Prompt davor. „Runde neu fragen“ fragt alle ihre Punkte; die neue
  Antwort ersetzt die frühere wie bisher, beurteilte Befunde bleiben. Punkte, zu denen eine Frage läuft, werden
  genannt und ausgelassen.
- Auf der Seite eines Punkts fragt „oder mit der Runde … fragen“ die Punkte der Runde ohne aktuelle Antwort zusammen
  mit diesem, im Teil, der ihn enthält. Die Gruppenfrage („die ganze Gruppe gesammelt fragen“) entfällt; die
  Einzelfrage bleibt.
- Der Prüf-Prompt bekommt eine Regel: Eine Abweichung, die mehrere Punkte betrifft, wird bei jedem davon genannt;
  kein Punkt bekommt „nein“, weil die Abweichung schon bei einem anderen steht.
- Diese Änderung macht keinen Modellaufruf.

**Ausgelegt**

- SE4 (riskante Sprachmittel) fehlte in der Liste, die der Maintainer bestätigt hat. Er kam zu „Nach draußen“, weil
  Ausführen von Text, eine Shell mit fremder Eingabe und unsicheres Deserialisieren Eingaben von außen betreffen.
- Die eigenen Punkte der Zielumgebung waren ebenfalls nicht genannt; sie bekommen eine eigene Runde statt keiner.
- Die Teile werden aus der Ausgabeschätzung je Punkt geschnitten, wie bei der Einzelfrage schon immer; eine geteilte
  Runde sagt das auf ihren Knöpfen.

**Ersetzt/geändert durch**

- Geändert durch 87 und 88: Die Runde „Abgleich mit der Vorgabe und Tests“ hält auch TE5 und TE6; DO1 und DO2 bilden eine eigene Runde „Dokumentation“, die keinen Code schickt.

## 85. Widersprüche als unerheblich markieren
2026-12-06

**Entscheidung**

- Der Maintainer: Manche Widersprüche sind vollkommen irrelevant oder spielen keinerlei Rolle. Widersprüche müssen
  entsprechend markiert werden können; markierte sind dann aus der weiteren Betrachtung raus.
- Der Umsetzer schlug vor, und der Maintainer ließ es so umsetzen: Die Markierung ist das Urteil des Nutzers mit
  Begründung, an die Dateien gebunden, und markierte Widersprüche bleiben als markiert aufgeführt, auch im Bericht.

**Verhalten**

- Schichtbrüche und Widersprüche zwischen Vorgabedateien lassen sich mit Begründung (höchstens 1000 Zeichen) als
  „unerheblich“ markieren, im unteren Fenster „Widersprüche“ und, für Widersprüche zwischen Vorgabedateien, im
  Lagebild. „Wieder aufnehmen“ nimmt die Markierung zurück.
- Eine Markierung, die gilt: Der Widerspruch zählt in der Statusleiste und am unteren Reiter nicht, fällt aus der
  offenen Liste, der Dateiansicht, der Gliederung, der Karte und den Dateien zum genaueren Ansehen heraus und geht
  nicht in die Arbeitsanweisungen; die Frage dazu nennt, wie viele ausgelassen sind.
- Markierte Widersprüche stehen am Ende der unteren Liste unter „Als unerheblich markiert“ mit Begründung und Datum.
  Der Bericht führt sie getrennt auf, mit Begründung und Datum, und seine Übersichtszeile sagt, wie viele
  Schichtbrüche markiert sind.
- Die Markierung ist an die Prüfsummen der Dateien gebunden, auf denen der Widerspruch beruht (beide Enden eines
  Schichtbruchs, jede Stelle eines Widerspruchs zwischen Vorgabedateien), und an das Lagebild, in dem sie gesetzt
  wurde. Eine geänderte Datei oder ein neues Lagebild öffnet sie wieder: Der Widerspruch zählt wieder und sagt, dass
  er markiert war und warum die Markierung nicht mehr gilt. Nichts wird zurückgesetzt oder gelöscht.
- Die Markierungen liegen in `widersprueche.json` im Datenordner des Projekts. Eine Datei, die sich nicht lesen
  lässt, wird abgelehnt, nie als leer genommen. Ein Widerspruch wird über seinen Schlüssel gefunden, der aus seinem
  Inhalt gebildet ist (`contradictionsOf`), nie über einen Titel.
- Diese Änderung macht keinen Modellaufruf.

**Ausgelegt**

- Fundstellen, deren Zitat nicht steht, lassen sich nicht markieren. Sie sind kein Widerspruch im Projekt, sondern
  ein Fehler der Antwort des Lagebilds, und verschwinden mit einem neuen Lagebild.
- „Aus der weiteren Betrachtung raus“ betrifft, was Widersprüche als offen zeigt, und die Arbeitsanweisungen. Die
  Fakten an den Prüfpunkten nutzen keine Schichtbrüche und bleiben unberührt; Prüfpunkte werden geurteilt wie bisher.

## 86. Vorgabe ist, was bei GD0 behalten ist; UB2 führt jede Fähigkeit zurück
2026-12-06

**Entscheidung**

- Der Maintainer: Es muss geprüft werden, ob die App etwas tut, was nicht in den Agentendateien beauftragt ist. Das
  ist UB2, und es soll nur mit den Dateien vergleichen, die bei GD0 behalten sind.
- Der Umsetzer fand drei Lücken: Jeder Prompt schickte die festen Namen aus 78 als Vorgabe, gleich was GD0
  entschied; UB2 trug nur den Fakt zu gestarteten Programmen; und die angenommenen Anforderungen kamen beim Abgleich
  nicht an. Der Maintainer wählte den Weg des Umsetzers: Vorgabe ist, was bei GD0 behalten ist, UB2 bekommt jede ohne
  KI gelesene Fähigkeit, und eine Runde mit UB1, UB2 oder UB3 bekommt die angenommenen Anforderungen.

**Verhalten**

- Sobald jede Markdown-Datei im Wurzelordner bei GD0 entschieden ist, schickt jeder Prompt, der Vorgabe trägt
  (Lagebild, Teil, Sichtung, Prüfrunden, Arbeitsanweisungen zu Widersprüchen), genau die behaltenen Dateien als
  Vorgabe, gleich wie sie heißen und was der Umfang ankreuzt. Herausgenommene gehen nicht mit, auch nicht als Code;
  der Prompt nennt sie unter der Vorgabe mit der Begründung des Nutzers. Solange eine Datei offen ist oder die
  Entscheidungen sich nicht lesen lassen, gehen wie bisher die Dateien mit bekanntem Namen mit, und der Prompt sagt,
  dass die Vorgabe noch nicht eingeordnet ist und welche Dateien offen sind.
- Was ainalyxr ohne KI aus der Vorgabe liest (Ausschlüsse, für UB3), liest es aus denselben Dateien. Das untere
  Fenster zeigt eine behaltene Datei als Vorgabe und eine herausgenommene als Text außerhalb des Umfangs; die Frage
  vor einer Prüfrunde zählt die Vorgabedateien, die mitgehen.
- UB2 nennt als Fakten gestartete Programme, Netzzugriff, Stellen, die Verbindungen annehmen, Schreiben von Dateien
  und Geheimnisse. Als Aussagen des Lagebilds nennt es die Funktionen ohne Aussage der Vorgabe (L2) mit Namen,
  höchstens 12 und wie viele mehr, und alle Wirkungen nach außen (L8). Im Prompt trägt UB2, wie vorzugehen ist: jede
  Fähigkeit nehmen und die Stelle der Vorgabe suchen, die sie verlangt; fehlt sie, ist das ein Befund mit Fundstelle
  im Code; eine Datei, die nicht als Vorgabe mitgeht, verlangt nichts.
- Ist die Vorgabe angenommen und hält die Annahme, trägt eine Runde mit UB1, UB2 oder UB3 unter der Vorgabe die
  angenommenen Anforderungen: Kennung, Datei und Zeile, die Anforderung in Worten des Modells, den wörtlichen Auszug.
  Die Schätzung zählt sie mit.
- Eine Antwort zu einem Prüfpunkt, die mit einer anderen Vorgabe entstand als der heutigen, ist veraltet: eine Datei,
  die heute als Vorgabe mitgeht und damals nicht, oder eine, die damals mitging und heute weder als Vorgabe noch als
  Code mitgeht. Zurückgesetzt wird nichts.
- Das Lagebild wird durch eine andere Vorgabe nicht veraltet; es beschreibt den Code. Entstand es mit einer anderen
  Vorgabe, sagen UB1, UB2 und UB3 das als Fakt mit den Dateien, weil L2 dann nicht mehr stimmen muss.
- Der Hinweis, dass eine Vorgabedatei gekürzt mitgeht, wird für die Dateien gefunden, die heute mitgehen.
- Diese Änderung löst keinen Aufruf eines Modells aus.

**Ausgelegt**

- „Antworten werden als veraltet gezeigt“ war für Antworten gesagt. Das Lagebild veraltet zu markieren, erzwänge in
  fast jedem Projekt ein neues Lagebild, weil GD0 danach kommt; deshalb bleibt das Lagebild, und die Grundlage steht
  dort, wo sie zählt, bei UB1 bis UB3.
- Die Frage zu Widersprüchen schickt ebenfalls Vorgabe und folgt derselben Regel, damit kein Prompt eine
  herausgenommene Datei als Vorgabe behandelt.
- Die Begründung, mit der der Nutzer eine Datei herausnimmt, geht so in den Prompt, wie er sie geschrieben hat. Sie
  ist sein eigener Text und kein Token oder Schlüssel.

## 87. Tests: Abdeckung von außen, gefundene Fehler, Grenzfälle
2026-12-06

**Entscheidung**

- Der Maintainer: Tests sollen nach ihrer Abdeckung beurteilt werden, 80 % sind wünschenswert; danach, ob es echte
  Tests sind oder nur für die Abdeckung geschriebene; und nach ihrer Tiefe.
- Der Umsetzer schlug vor, und der Maintainer entschied, so zu bauen: drei neue Punkte in der Gruppe TE, ein
  Abdeckungsziel von 80 %, das ein Zielumgebungs-Katalog nur anheben kann, und ohne KI gelesene Fakten zu den Tests,
  die ausdrücklich sagen, dass sie keine Abdeckung sind.

**Verhalten**

- Der feste Katalog hat 41 Punkte. Neu in der Gruppe TE, jeder gilt, wenn Tests vorhanden sind (`tests`), informiert
  bei normalem und ist Pflicht bei hohem Schutzbedarf:
  - TE4 „Abdeckung gemessen und erreicht“: Für diesen Stand ist die Abdeckung der Zeilen gemessen und erreicht das Ziel.
    Kein Modell wird gefragt; ainalyxr führt keine Tests aus, und ein Modell kann nicht messen. Der Beleg kommt von
    außen, in dem Feld, das jeder Punkt dafür hat (Quelle T).
  - TE5 „Tests können Fehler finden“: Jeder Test prüft ein Ergebnis gegen eine Erwartung; keiner führt nur Code aus,
    keiner ist ohne Prüfung, keiner ersetzt die geprüfte Einheit selbst durch eine Attrappe (Quelle KM).
  - TE6 „Grenzfälle und Fehlerwege geprüft“: Für jede getestete Funktion gibt es Tests für Grenzwerte, falsche
    Eingaben und Fehlerwege, wo es sie gibt (Quelle KM).
- Der Schalter `tests` schaltet jetzt TE2, TE4, TE5 und TE6.
- Das Abdeckungsziel ist 80 % (`COVERAGE_TARGET`). Ein Zielumgebungs-Katalog kann `abdeckung` auf eine ganze Zahl von
  80 bis 100 setzen; alles andere weist die ganze Datei ab. „Erfüllt“ bei TE4 nennt das geltende Ziel. Die
  Änderungsliste einer neuen Katalogfassung nennt ein geändertes Ziel.
- Ohne KI gelesene Fakten, bei TE1, TE2, TE4, TE5 und TE6, wo sie passen: wie viele Dateien nach Pfad oder Name Tests
  sind; wie viele davon im Umfang sind und mitgehen (keine im Umfang: Ein Modell sieht keinen Test, und was es über
  Tests sagt, stützt sich nicht darauf); Testdateien im Umfang, die Tests, aber keine erkennbare Prüfung enthalten,
  und solche mit weniger Prüfungen als Tests, je Zeile nach einer festen Namensliste gezählt; wie viele Quelldateien
  im Umfang ein Test importiert, wo ainalyxr die Importe jeder Testdatei liest. Der letzte sagt mit eigenen Worten,
  dass er keine Abdeckung ist.
- TE5 und TE6 werden in der Runde „Abgleich mit der Vorgabe und Tests“ gefragt, zusammen mit UB1 bis UB3, TE1, TE2 und
  SC1. TE4 wird nicht gefragt.
- Diese Änderung löst keinen Aufruf eines Modells aus.

**Ausgelegt**

- „Echte Tests oder nur für die Abdeckung“ ist als TE5 gefragt: Ein Test, der Code ausführt, ohne ein Ergebnis zu
  prüfen, hebt die Abdeckung und findet nichts. „Tiefe“ ist als TE6 gefragt.
- Die Zahl der Importe steht bei TE4 nur als Hinweis, wo man hinsehen kann. Sie wird nie als Abdeckung gezeigt und
  beurteilt TE4 nicht.
- Ein Katalog kann das Ziel anheben, nicht senken, weil ein Katalog nur verschärft.

## 88. Dokumentation: jede Funktion beschrieben, nichts Beschriebenes fehlt
2026-12-06

**Entscheidung**

- Der Maintainer: Die Dokumentation der Funktionen der App soll geprüft werden; wie man das misst, war offen.
- Der Umsetzer schlug vor, und der Maintainer entschied, so zu bauen: Der Maßstab ist, was das Produkt für seinen
  Nutzer kann, genommen aus den Funktionen des Lagebilds (L2) und den angenommenen Anforderungen an das Verhalten, und
  der Abgleich läuft in beide Richtungen in einer eigenen Runde, die die Dokumentation und keinen Code schickt.

**Verhalten**

- Neue Gruppe DO „Dokumentation“ vor EN, mit zwei Punkten, die immer gelten, bei normalem Schutzbedarf informieren
  und bei hohem Pflicht sind (Quelle KM):
  - DO1 „jede Funktion beschrieben“: Jede Funktion des Produkts und jede angenommene Anforderung an sein Verhalten ist
    so beschrieben, dass ein Nutzer sie findet und versteht.
  - DO2 „nichts Beschriebenes fehlt im Produkt“: Alles, was die Dokumentation beschreibt, gibt es im Produkt so, wie
    es beschrieben ist.
- Dokumentation ist jede Markdown-Datei (`.md`, `.markdown`) im Wurzelordner oder unter `docs/` oder `doc/`, die
  keine Vorgabe ist. Der Umfang schränkt sie nicht ein. Der Nutzer kann eine Datei mit Begründung (höchstens 1000
  Zeichen) herausnehmen und wieder aufnehmen; die Entscheidungen liegen bei der Prüfung (`docsOut`), und eine Datei,
  die sich nicht lesen lässt, wird abgewiesen, nie als leer genommen.
- Fakten bei DO1 und DO2: welche Dateien als Dokumentation zählen oder dass keine gefunden wurde, und welche der
  Nutzer herausgenommen hat. Aussagen des Lagebilds: jede in L2 genannte Funktion.
- DO1 und DO2 werden in einer eigenen Runde „Dokumentation“ gefragt. Sie schickt keinen Code und keine Vorgabedatei:
  An der Stelle der Vorgabe stehen die angenommenen Anforderungen an das Verhalten (oder der Hinweis, dass die Vorgabe
  noch nicht angenommen ist), an der Stelle des Codes die Dokumentation (oder „keine Dokumentation“). Die Schätzung
  zählt die Dokumentation. DO-Punkte lassen sich nicht zusammen mit anderen Punkten in einer Frage stellen.
- Eine Antwort zu DO1 oder DO2 ist veraltet, wenn sich die Menge der Dokumentation seither geändert hat: eine Datei
  dazu oder eine weg. Geänderte Dateien machen sie veraltet wie jede Antwort.
- Diese Änderung löst keinen Aufruf eines Modells aus.

**Ausgelegt**

- Was ein Nutzer des Produkts tun kann, ist, was das Lagebild über Funktionen sagt; ainalyxr liest keinen eigenen
  Maßstab für Dokumentation. Das Lagebild ist eine Behauptung, also stützt sich auch DO1 auf eine Behauptung; die
  Fakten sagen, welche Dateien geschickt wurden.
- Die Runde schickt keinen Code und bleibt deshalb günstig; ob eine beschriebene Funktion existiert, wird an den
  Aussagen des Lagebilds beurteilt, und eine Antwort kann keinen Code zitieren, der ihr nicht geschickt wurde.

## 89. Eine Grenze für den Verbrauch je Lauf
2026-12-07

**Entscheidung**

- Beauftragt mit 72. Der Maintainer wählte diesen Auftrag als nächsten, vor Gruppen, zwei Modellen und der festen
  Form, die die Aufrufe vervielfachen.
- Der Umsetzer legte eine Lesart vor, und der Maintainer entschied, so zu bauen: Ein Lauf ist alles, was eine
  Bestätigung startet; die Grenze steht in der Frage vor dem Aufruf; vor jedem Aufruf wird gerechnet, und ein Aufruf,
  der die Grenze überschreiten würde, geht nicht hinaus; was gesendet ist, läuft zu Ende. Dazu zwei Vorschläge des
  Umsetzers, beide angenommen: Die Grenze ist freiwillig, mit einem Vorgabewert in den Einstellungen; und eine
  Zusammenfassung in Stufen wird nicht fortgesetzt, sondern neu gestartet, damit 62 gilt.

**Verhalten**

- Ein Lauf ist alles, was eine Bestätigung startet. Heute sind das die Lagebilder mehrerer Teile und eine
  Zusammenfassung in Stufen; alles andere schickt einen Aufruf je Bestätigung.
- Die Frage vor einem Lauf mit mehr als einem Aufruf hat ein Feld „Grenze für diesen Lauf (Tokens)“. Leer heißt keine
  Grenze. Es ist mit dem Wert aus den Einstellungen („Grenze je Lauf“) vorbelegt, anfangs leer. Die Frage sagt nach der
  Schätzung, wie viele Aufrufe unter die Grenze passen. Eine Grenze, die keine ganze Zahl von 1 bis 1.000.000.000 ist
  oder unter der Schätzung des ersten Aufrufs liegt, sperrt „Senden“. Die Grenze ersetzt die Frage nicht.
- Bestätigt, öffnet die App beim Dienst einen Lauf mit Art, Zielen, Grenze und Modell; das sendet nichts. Jeder Aufruf
  nennt seinen Lauf. Ein Aufruf mit einem anderen Modell als dem des Laufs, für ein Ziel außerhalb des Laufs oder für
  einen unbekannten Lauf wird abgelehnt.
- Unmittelbar bevor ein Aufruf des Laufs übergeben wird, also nachdem er seinen Platz in der Schlange (56) hat, rechnet
  der Dienst: Verbrauchtes, die Schätzung jedes Aufrufs des Laufs, der noch läuft, und die Schätzung dieses Aufrufs,
  je Eingabe und Ausgabe, so wie der Anbieter zählt (64). Liegt die Summe über der Grenze, geht der Aufruf nicht hinaus
  und jeder spätere Aufruf des Laufs auch nicht. Der Lauf hält so an, ohne einen Aufruf zu überspringen.
- Ein so zurückgehaltener Aufruf endet als „an der Grenze des Laufs angehalten, nichts gesendet“. Er zählt nicht als
  Aufruf in `verbrauch.json` und hinterlässt nichts unter `verworfen/`. Die Meldungen fassen solche Aufrufe in einem
  Eintrag zusammen und nennen sie.
- Verbrauchtes ist, was die Anbieter gemeldet haben. Für einen Aufruf, der hinausging und ohne Meldung endete
  (abgebrochen nach dem Senden, ohne Antwort), zählt seine Schätzung, getrennt geführt und als geschätzt genannt.
- Ein angehaltener Lauf liegt in `laeufe.json` im Ordner des Projekts, je Art einer, mit Zeitpunkt, Grenze, Zielen, was
  gespeichert und was nicht gesendet wurde, Verbrauch, Modell, Sprache, Fassung des Prompts und dem Stand, für den er
  bestätigt wurde (Stand, Hashes aller gelesenen Dateien, Umfang). Er übersteht einen Neustart.
- Die Startseite zeigt unter „Angehaltene Läufe“ jeden mit diesen Angaben. Ein Lauf für Lagebilder von Teilen lässt
  sich fortsetzen, wenn Stand und Prompt gleich sind und Teile ohne aktuelles Lagebild übrig sind: „Fortsetzen …“ öffnet
  eine neue Frage für diese Teile mit einer neuen Grenze, mit dem Modell des Laufs und ohne Wahl eines anderen. Der
  Dienst prüft Stand, Modell und Prompt noch einmal und lehnt ab, wenn sich etwas geändert hat, mit dem, was sich
  geändert hat. Eine Zusammenfassung in Stufen wird nicht fortgesetzt; die Seite sagt, dass sie neu gestartet wird.
- „Verwerfen“ nimmt einen angehaltenen Lauf aus der Liste; was er gespeichert hat, bleibt. Ein neuer Lauf einer Art
  ersetzt den angehaltenen derselben Art.
- Lässt sich `laeufe.json` nicht lesen, sagt die Startseite das; die Datei wird nie als leer genommen.
- Diese Änderung löst keinen Aufruf eines Modells aus.

**Ausgelegt**

- Welcher Teil zuerst an die Schlange kommt, ist nicht festgelegt; die Teile gehen als einzelne Anfragen hinaus. Fest
  ist nur, dass nach dem ersten zurückgehaltenen Aufruf keiner des Laufs mehr hinausgeht.
- Ein Lauf mit nur einem Aufruf hat kein Feld für die Grenze: Die Frage nennt seine Schätzung schon, und anhalten lässt
  sich ein einzelner Aufruf nicht.
- Für eine Zusammenfassung in Stufen nimmt die Frage den Durchschnitt der geplanten Aufrufe als Schätzung je Aufruf;
  der Dienst rechnet je Gruppe mit ihrer eigenen Größe.
- Eine `laeufe.json`, die sich nicht lesen lässt, ersetzt der nächste Lauf. Sie hält kein Ergebnis, sondern nur, was
  sich fortsetzen lässt; was sie enthielt, ist nicht bekannt und wird nicht übernommen.
- Die Grenze steht als Vorgabewert in `settings.json` bei den Daten von ainalyxr, für alle Projekte gleich, nicht je
  Projekt.

**Ersetzt/geändert durch**

- Auch ein Lauf zu Prüfpunkten in Gruppen ist ein Lauf und lässt sich fortsetzen: 90.

## 90. Prüfpunkte in Gruppen von Quelldateien
2026-12-07

**Entscheidung**

- Beauftragt mit 72, mit den Bedingungen aus `TODO.md`: Jede Gruppe hat einen eigenen Aufruf, eine eigene Antwort und
  eigene Befunde, an ihre Dateien gebunden. Es gibt keine Antwort für den ganzen Punkt. Geschnitten wird nur zwischen
  ganzen Dateien. Eine gescheiterte Gruppe wird genannt. Die Frage nennt Aufrufe und Verbrauch.
- Der Umsetzer legte eine Lesart mit vier offenen Fragen und je einer Empfehlung vor, und der Maintainer entschied, so
  zu bauen:
  - Die Gruppen sind die Teile der Sichtung. Ein Teil, der für eine Frage zu einem Punkt zu groß ist, wird nach Pfad
    weiter geteilt. Eine Datei, die allein nicht passt, bleibt ungefragt und wird genannt; sie wird nie gekürzt.
  - Zuerst wird nach Gruppen geteilt. Passen die Punkte einer Runde in einer Gruppe nicht in einen Aufruf, werden die
    Punkte darin geteilt wie bisher (84).
  - Eine Gruppe sieht die Pfade der übrigen Quelldateien, nicht ihren Inhalt.
  - Die zuletzt gefragte Art von Antwort gilt, die andere steht als frühere da. Antworten einer früheren Einteilung
    werden nicht mit denen von heute gemischt.

**Verhalten**

- In Gruppen wird gefragt, wenn eine Frage zu einem Punkt mit dem ganzen Code im Umfang nach der Schätzung nicht in
  einen Aufruf des Modells des Projekts passt (60), gezählt wie beim Anbieter (64) und mit den angenommenen
  Anforderungen (86). Sonst wird gefragt wie bisher. Die Punkte der Dokumentation werden nie in Gruppen gefragt (88).
- Die Gruppen sind die Teile des Plans; ohne Plan sind alle Quelldateien ein Teil. Passt die Frage eines Teils zu
  einem Punkt nicht, wird er in Pfadfolge zwischen ganzen Dateien weiter geteilt („Name (1/2)“). Eine Datei, die
  allein nicht passt, bildet eine Gruppe, die nicht passt. Sie wird nicht gefragt und nicht gekürzt; die Seite des
  Punkts, die Frage und der Prüfbogen nennen sie.
- Eine Gruppe ist an ihre Dateien gebunden, nicht an ihren Namen. Eine Antwort gehört nur dann zu einer Gruppe von
  heute, wenn die Dateien dieselben sind.
- Jeder Aufruf trägt die Vorgabe, die Anforderungen, wo die Runde sie trägt, die Punkte mit dem Gelesenen und den
  Aussagen des Lagebilds, den Quelltext der Gruppe und die Pfade der übrigen Quelldateien im Umfang. Es sind höchstens
  1500 Pfade, die übrigen werden gezählt. Der Prompt sagt, dass in Gruppen gefragt wird, und verlangt, was außerhalb
  liegt, unter „nicht_gesehen“ zu nennen. Fundstellen werden gegen die Dateien geprüft, die mitgingen.
- Eine Frage geht an die Gruppen, die passen und in denen einer der Punkte keine Antwort für den heutigen Stand hat.
  „Neu fragen“ geht an alle, die passen. Die Teile einer Runde richten sich nach der größten Gruppe, die passt.
- Alle Aufrufe einer Bestätigung sind ein Lauf mit Grenze (89). Die Frage nennt:
  - die Gruppen;
  - die Zahl der Aufrufe und was jeder trägt;
  - den geschätzten Verbrauch zusammen;
  - Gruppen, die nicht passen;
  - Gruppen, die nicht noch einmal gefragt werden.
- Vor dem ersten Aufruf prüft der Dienst alle Dateien des Laufs auf Geheimnisse und den größten Aufruf gegen die
  Grenzen des Modells.
- Jede Antwort wird ganz übernommen oder ganz verworfen (57). Gespeichert wird sie für ihre Gruppe in `review.json`
  unter `groupAnswers`, je Punkt, mit den Dateien und ihren Hashes. Eine neue Antwort derselben Gruppe ersetzt die
  frühere. Offene Befunde gehen mit ihr, geurteilte bleiben als frühere. Jeder Befund nennt seine Gruppe.
- Es gibt keine Antwort für den ganzen Punkt, und nichts wird zusammengeführt. Die Seite des Punkts zeigt je Gruppe
  von heute eines davon:
  - ihre Antwort;
  - „noch keine Antwort“;
  - „passt nicht in einen Aufruf“;
  - wie ihr letzter Aufruf endete: gescheitert mit Grund, angehalten oder abgebrochen.
- Darunter nennt die Seite die Gruppen ohne Antwort für den heutigen Stand. Beantwortet ist ein Punkt erst, wenn jede
  Gruppe von heute eine Antwort für ihre Dateien hat, so wie sie jetzt sind.
- Ändert sich eine Datei, veraltet nur die Antwort ihrer Gruppe.
- Ist eine Gruppenantwort neuer als die Antwort für das ganze Projekt, gelten die Gruppenantworten, und die ganze
  steht als frühere da. Sonst gilt die ganze, und die Gruppenantworten stehen als ältere da. Antworten, deren Dateien
  heute keine Gruppe bilden, stehen getrennt unter „frühere Einteilung“.
- Ein Urteil bindet sich an die Dateien der geltenden Antworten. Eine behauptete Abweichung in einer Gruppe hält den
  Punkt aus der gesammelten Bestätigung.
- Ein angehaltener Lauf in Gruppen lässt sich fortsetzen wie einer für Teile. Er geht dann mit denselben Punkten und
  dem Modell des Laufs an die Gruppen ohne gespeicherte Antwort.
- Bericht und Prüfbogen nennen je Punkt die Antworten je Gruppe und die Gruppen ohne Antwort. Jede Gruppenantwort
  steht als eigener Aufruf unter den Aufrufen.
- Diese Änderung löst keinen Aufruf eines Modells aus.

**Ausgelegt**

- Ob in Gruppen gefragt wird und welche Gruppen es gibt, richtet sich wie die Teile nach dem Modell des Projekts. Wählt
  die Frage ein anderes Modell, bleiben die Gruppen gleich. Passt ein Aufruf mit diesem Modell nicht, lehnt der Dienst
  ab.
- Die Gruppen werden mit den angenommenen Anforderungen geschnitten, auch für Runden, die sie nicht tragen. So hängt
  eine Gruppe nicht von der Runde ab.
- Eine Frage an eine Gruppe trägt alle gefragten Punkte, auch einen, der dort schon eine aktuelle Antwort hat. Dessen
  Antwort wird dann ersetzt.
- Wie der letzte Aufruf einer Gruppe endete, kennt die App nur, solange der Dienst läuft. Gespeichert wird nur, was
  ganz übernommen wurde; verworfene Antworten liegen unter `verworfen/` (57).
- Eine Antwort für das ganze Projekt nimmt beim Speichern die offenen Befunde der Gruppenantworten zu ihren Punkten
  mit, und umgekehrt, so wie eine neue Antwort die einer früheren.

## 91. Rückfragen zu einem Kommentar oder einem Befund
2026-12-07

**Entscheidung**

- Beauftragt mit 72, mit der Bedingung aus `TODO.md`: Die Antwort bleibt eine Behauptung; die Frage vor dem Aufruf
  nennt, was mitgeht.
- Der Umsetzer legte eine Lesart vor, und der Maintainer entschied, so zu bauen:
  - Gefragt wird an einem Kommentar einer Datei, als Ganzes, an einem Abschnitt oder an einem Hinweis zum genauer
    Hinsehen, oder an einem einzelnen Befund. Die Frage ist freier Text.
  - Zu einem Kommentar gehen die Datei mit Zeilennummern und der gefragte Teil des Kommentars mit. Zu einem Befund
    gehen die Frage des Prüfpunkts, was „erfüllt“ heißt, der Befund mit seinen Fundstellen und deren Prüfung und die
    Dateien, die er nennt, ganz mit. Frühere Rückfragen an derselben Stelle gehen als Verlauf mit, als ungeprüfte
    Aussagen einer KI. Notizen gehen nicht mit.
  - Die Antwort hat eine feste Form; ihre Fundstellen werden geprüft. Eine leere, abgeschnittene oder unbrauchbare
    Antwort wird ganz verworfen (57).
  - Die Antwort ist eine Aussage einer KI unter dem Abschnitt oder dem Befund, ohne Urteilsknöpfe. Kommentar, Befund
    und Urteil bleiben unverändert; als Befund übernehmen lässt sie sich nicht.
  - Sie ist an die Hashes der gesendeten Dateien gebunden. Eine geänderte Datei lässt sie veralten; sie bleibt
    sichtbar. Rückfragen zu einem Kommentar gehören zu diesem Kommentar und stehen nach einem neuen als „zu einem
    früheren Kommentar“ da.
  - Bericht: Rückfragen stehen unter den Aufrufen und an Befunden und Kommentaren, als Aussagen einer KI.
  - Jede Rückfrage ist ein einzelner Aufruf, kein Lauf.

**Verhalten**

- Auf der Seite einer Datei steht unter dem Kommentar der Abschnitt „Rückfragen“. Man wählt, wozu man fragt: den
  Kommentar als Ganzes, einen Abschnitt in der Reihenfolge der Datei oder einen Hinweis. An jedem Befund steht
  „Rückfrage stellen …“. Die Frage hat höchstens 2000 Zeichen; eine leere oder längere wird abgelehnt, nie gekürzt.
- Gefragt wird nur an einem aktuellen Kommentar. Ist die Datei seitdem geändert, sagt die App, dass sie zuerst neu zu
  kommentieren ist. An einem Befund wird nur gefragt, solange die Einstufung festgelegt ist, sein Prüfpunkt gilt und
  sich keine seiner Dateien seit seiner Antwort geändert hat.
- Die Stelle wird über ihren Ort bestimmt, nie über ihren Wortlaut: beim Kommentar über die Datei, den Teil und
  seine Nummer in der gespeicherten Antwort, beim Befund über seine Kennung.
- Der Prompt trägt:
  - den Stand;
  - die gefragte Aussage, als Aussage einer KI gekennzeichnet; beim Kommentar als Ganzes Zweck, Rolle, Kernpunkte und
    Stellen zum Hinsehen, nicht die Erklärungen zwischen den Zeilen;
  - die letzten sechs Rückfragen an dieser Stelle mit ihren Antworten, als nicht geprüft gekennzeichnet; wie viele
    ältere nicht mitgehen, steht da;
  - die Frage;
  - die Dateien ganz, mit Zeilennummern. Nennt ein Befund keine Datei, geht keine mit, und der Prompt sagt das.
- Die Antwortform verlangt `antwort`, `fundstellen` und `nicht_gesehen`. Höchstens fünf Fundstellen; das ist eine
  Grenze, keine Vorgabe, und was wegen der Grenze fehlt, wird unter `nicht_gesehen` genannt. Die Schlüssel sind in
  jeder Sprache dieselben.
- Die Frage vor dem Aufruf zeigt die gefragte Aussage, die Frage, welche Dateien mit wie vielen Zeilen mitgehen, wie
  viele frühere Rückfragen mitgehen und dass Notizen nicht mitgehen. Dazu kommen wie bei jedem Aufruf Schätzung,
  Grenzen des Modells und Prompt. Dateien, Frage und Verlauf werden vor dem Senden auf Geheimnisse geprüft.
- Ohne Antwort auf die Frage oder mit mehr als zwölf Fundstellen wird die Antwort ganz verworfen und unter
  `verworfen/` abgelegt. Jede Fundstelle wird gegen die gesendeten Dateien geprüft und mit dem Ergebnis gezeigt, wie
  an Befunden (Zeile der KI, Zeile, in der das Zitat wörtlich steht, oder Länge der Datei).
- Gespeichert wird in `rueckfragen.json`, mit der Frage, der Antwort, den Hashes der gesendeten Dateien und dem
  Aufruf. Eine Rückfrage zu einem Kommentar trägt den Hash der Datei und die Zeit des Kommentars, zu dem sie gestellt
  wurde. Eine Datei, die sich nicht lesen lässt, wird ganz abgelehnt und nie überschrieben; die App sagt das.
- Die Antworten stehen in der Reihenfolge, in der gefragt wurde, an ihrer Stelle. Eine Antwort, deren Datei sich
  geändert hat, nennt die Datei und dass sie sich auf den früheren Stand bezieht. Rückfragen zu einem früheren
  Kommentar oder zu einem Teil, den der Kommentar nicht mehr hat, stehen zusammen am Ende.
- Rückfragen an verschiedenen Stellen dürfen zugleich laufen; an derselben Stelle wird eine zweite abgelehnt, solange
  die erste läuft, damit der Verlauf vollständig bleibt.
- Der Bericht nennt jede Rückfrage unter den Aufrufen und zeigt sie an ihrem Befund oder Kommentar, als Aussage einer
  KI.
- Diese Änderung löst keinen Aufruf eines Modells aus.

**Ausgelegt**

- Die Zahlen hat der Umsetzer gewählt: 2000 Zeichen für die Frage, sechs frühere Rückfragen im Verlauf, fünf
  Fundstellen in der Form und zwölf als harte Grenze, 3000 Token geschätzte Ausgabe.
- An einem Befund, dessen Datei sich geändert hat, wird nicht gefragt, wie an einem veralteten Kommentar: Die Frage
  ginge sonst mit einer Aussage über einen Stand, der nicht mitgeht.
- Mit einem neuen Kommentar beginnt der Verlauf neu; Rückfragen zum früheren gehen nicht mit.
- Eine Rückfrage zählt ihren Verbrauch wie jeder Aufruf, aber nicht gegen die Grenze je Lauf (89), weil sie kein
  Lauf ist.

## 92. Belege von außen, spätere KI-Abweichungen und geänderte Kataloge
2026-12-25

**Entscheidung**

- Wird ein Beleg von außen geändert oder entfernt, veralten das Urteil zum betroffenen Punkt
  und die Abschlussentscheidung.
- Meldet eine neue KI-Antwort bei unveränderten Dateien und gleichem Prüfmaßstab eine
  Abweichung, bleibt das menschliche Urteil bestehen. Die App hebt die Abweichung hervor.
  Bereits bestätigte Befunde bleiben maßgeblich.
- Bei einer Katalogänderung sind nur geänderte Punkte und betroffene Vergleiche erneut
  zu prüfen.

**Verhalten**

- Der Beleg bleibt eine Angabe des Prüfers. Beim Ändern oder Entfernen merkt sich das Urteil
  die Änderung und der Abschluss die betroffenen Kennungen. Das gilt auch für informierende
  Punkte. Nur ein veraltetes Pflichturteil blockiert dadurch die Freigaberegel. Ein neues
  Punkturteil ersetzt keine neue Abschlussentscheidung.
- Prüfplan, Punktansicht, Abschluss, Prüfbogen und Bericht zeigen den Hinweis auf eine spätere
  KI-Abweichung. Er ändert weder Urteil noch Freigaberegel. Eine veränderte Befundliste kann
  wie bisher den Abschluss veralten lassen (36).
- S13 bindet weiterhin die Katalogdatei und gegebenenfalls den Standort (26, 27).
  Nach erneuter Festlegung bleiben fachlich unveränderte Urteile gültig.
  Der Abschluss bleibt an die ursprüngliche Einstufung gebunden.

**Ausgelegt**

- Die erste Erfassung eines Belegs und das erneute Speichern gleichen Texts ändern kein Urteil.
  Nach dem Entfernen macht das Wiedereintragen des Texts kein veraltetes Urteil wieder gültig.
- Als Hinweis zählt „ja“ oder „teilweise“ in einer aktuellen Antwort nach dem Urteil, auch in
  einer einzelnen heutigen Gruppe. Mit einem neuen Urteil oder dem Wegfall der meldenden
  Antwort erlischt der Hinweis.
- Für Paketlisten gilt derselbe Vergleich wie bei der Paketprüfung. Reihenfolge, Wiederholungen
  und Großschreibung sind unerheblich. Bei Wegen zählen die betroffene Richtung und die
  tatsächlich verglichenen Dienste und Verbindungen. Bei TE4 zählt das wirksame Abdeckungsziel.

Siehe [Abhängigkeitsmatrix](abhaengigkeitsmatrix.md) mit den zugehörigen Tests.

**Ersetzt/geändert durch**

- Entscheidung 94 regelt, wie der Prüfer die Wirkung eines bestätigten Befunds nach
  einer Behebung aufheben kann. Eine spätere KI-Antwort allein bleibt ohne diese Wirkung.

## 93. Kontext von Dateikommentaren und Grundlage der Sichtung
2026-12-25

**Entscheidung**

- Bei unveränderter Datei veraltet ihr Kommentar genau dann, wenn sich der tatsächlich
  mitgesendete fachliche Kontext geändert hat.
- Bei geänderter Grundlage zeigt die App den Sichtungsplan als veraltet an. Der Prüfer muss
  ausdrücklich bestätigen, bevor er den Umfang erneut aus diesem Plan übernimmt. Die Teile
  bleiben nutzbar.
- Fehlt der frühere Vergleichswert, zeigt die App das Ergebnis als ungeprüft an. Für die
  Verwendung gelten dieselben Einschränkungen wie bei einem veralteten Ergebnis.

**Verhalten**

- Die App vergleicht die Aussagen des Lagebilds zur Datei, ihre Importe in beiden Richtungen
  und die genannten Wirkungen nach außen. Der Vergleichswert entsteht vor dem Aufruf.
  Bei veralteten oder ungeprüften Kommentaren entfallen Anzeige im Code, neue Rückfragen
  und die Übernahme weiterer Hinweise. Übernommene Befunde behalten ihre Belege (77, 91).
- Die Sichtung vergleicht Ordnerstatistik, Dateiliste, Werkzeughinweise, ausgewertete
  Verbindungen zwischen Ordnern, Hinweise zur Auswahl und die übermittelten Texte aus
  Vorgabe- und Builddateien. Es gelten die Grenzen der tatsächlich gesendeten Ausschnitte.
  Die Teile richten sich weiterhin nach dem heutigen Umfang. Ihre eigene Gültigkeit
  entscheidet über die Zusammenfassung (54, 62).
- Eine Bestätigung gilt nur für den angezeigten Plan und den verglichenen Stand. Sie
  aktualisiert den Plan nicht. Ein Kommentar aus einem alten Client-Export ohne Kontext
  bleibt ungeprüft.

**Ausgelegt**

- Laufzeitpunkt, Git-Stand und das Modellbudget für die Größe der Teile sind keine
  fachlichen Vergleichswerte. Ein erneuter Lauf mit gleichem Inhalt entwertet nichts.
  Kehrt die verglichene Grundlage exakt zurück, gilt der Vergleich wieder als bestanden.

## 94. Prüfstände und Befunde in der Folgeprüfung
2026-12-25

**Entscheidung**

1. Der Prüfer kann einen Prüfstand mit Namen festhalten. Bei jeder Entscheidung „darf“
   oder „darf nicht“ entsteht automatisch ein Prüfstand. Der Vergleich mit dem letzten
   Öffnen bleibt erhalten (81).
2. Für den Zeilenvergleich stammt der frühere Text aus dem lokalen Git oder einem zweiten
   Ordner. Der Dateihash muss mit dem gespeicherten Stand übereinstimmen. Fehlt der passende
   Text, zeigt die App nur die Dateiänderung. Sie legt keine zusätzlichen Quelltextkopien an.
3. Nur eine fortgeführte Befund-ID bei passendem Prüfpunkt führt die App automatisch
   zu demselben Befund. Neue KI-Treffer und verschobene Fundstellen legt sie dem Prüfer
   zur Bestätigung vor.
4. Der Prüfer bestätigt eine Behebung mit Begründung und aktuellem Beleg. Das kann etwa
   eine geprüfte Stelle, eine dokumentierte Entfernung oder ein externer Nachweis sein.
   „Nicht wiedergefunden“ bleibt von „Behebung bestätigt“ getrennt (72).
5. Die Bestätigung hebt nur die Sperre dieses Befunds auf. Das frühere „stimmt“ bleibt
   erhalten. Für „erfüllt“ braucht es ein neues Punkturteil (36, 92).
6. Gültige Punkturteile zählen in der Folgeprüfung weiter. Die Folgeprüfung braucht
   eine eigene Abschlussentscheidung.

**Umgesetzt.** Prüfstände, Befundverlauf (95), Vergleich mit Zeilenansicht und Folgeprüfung (96) sind verfügbar.
Das [Konzept](pruefstaende.md) beschreibt auch die noch ausstehenden Schritte.

## 95. Prüfstände mit Lücken und Erhalt der Befunde
2026-12-25

**Entscheidung**

1. Schon nach dem Öffnen kann der Prüfer einen benannten Stand festhalten. Fehlende
   Einstufung und fehlende Prüfergebnisse sind als Lücken auszuweisen.
2. Auch während laufender KI-Prüfungen ist das Speichern möglich. Der Stand kennzeichnet
   die ausstehenden Prüfungen. Ihre Ergebnisse zählen erst in späteren Ständen.
3. Zurückgenommene Kommentarhinweise und ersetzte offene Treffer verschwinden aus der
   aktiven Liste. Im Verlauf und im Export bleiben die ursprüngliche Aussage, ihre
   Fundstellen und ihre Herkunft erhalten.

**Ausgelegt**

- Gleichnamige Stände haben eigene Kennungen. Eine spätere Rücknahme der Entscheidung
  ändert den damaligen Stand nicht. Die Freigaberegel bleibt unverändert.
- Der Verlauf älterer Prüfungen beginnt mit dem ersten Schreiben im neuen Format.
  Bereits verlorene Beobachtungen bleiben unbekannt. Für externe Belege enthält der
  Verlauf nur Prüfpunkt, Vorhandensein und Versionskennung (92).

## 96. Abschluss, Nachprüfung und Rückfall
2026-12-25

**Entscheidung**

1. Je Projekt kann eine Folgeprüfung laufen. „Darf“ und „Darf nicht“ schließen sie ab.
   Der Prüfer kann sie auch mit Begründung ohne Entscheidung beenden.
2. „Nicht wiedergefunden“ setzt eine dokumentierte Nachprüfung durch den Prüfer voraus.
   Er gibt den untersuchten Bereich und die Grenzen an. Die Sperre eines bestätigten
   Befunds bleibt bestehen.
3. Ein neuer Treffer am selben Prüfpunkt nach einer bestätigten Behebung ist ein
   Warnhinweis. Erst die bestätigte Zuordnung und ein eigenes „stimmt“ zur neuen
   Beobachtung bestätigen den Rückfall.

**Umgesetzt** in [Stufe 4](pruefstaende.md#umgesetzt-in-stufe-4) zusammen mit 94.

## 97. Ergebnis einer Folgeprüfung
2026-12-25

**Entscheidung**

1. Übersicht, Prüfbogen und PDF zeigen den laufenden Durchgang, sonst den letzten
   Abschluss mit seinem damaligen Ergebnis. Ältere Durchgänge sind auswählbar.
   Der aktuelle Arbeitsstand steht getrennt daneben.
2. Das PDF enthält das Ergebnis je Befund mit B-Nummern, Fundstellen, Begründungen,
   Art des Belegs und allen Prüflücken. Das vollständige Aktionsprotokoll steht in
   der App und im ZIP zur Verfügung.
3. Neue Beobachtungen mit ungeklärter Zuordnung zählen gesondert als offene
   Zuordnungen. Bis zur Klärung zählen sie weder als neue noch als fortbestehende
   Befunde.

**Umgesetzt** in [Stufe 5](pruefstaende.md#umgesetzt-in-stufe-5).

## 98. Form der Befunde und Gegenprüfung
2026-12-25

**Entscheidung**

1. Neue KI-Punktprüfungen beschreiben je Befund Einstieg, Weg, Schutzmaßnahmen,
   Wirkung und Annahmen. Fehlen Angaben, benennt die KI die Lücke. Frühere Befunde
   und übernommene Kommentarhinweise behalten ihre ursprüngliche Form.
2. Der Prüfer kann eine einzelne Beobachtung gegenprüfen lassen, auch einen älteren
   Befund oder einen übernommenen Hinweis. Jeder Aufruf braucht eine eigene Bestätigung.
   Mit gehen die Aussage, der Maßstab und der aktuelle Prüfbereich der ursprünglichen
   Frage. Prüferurteile und frühere KI-Diskussionen bleiben außen vor.
3. Ein Gegenbeleg erscheint als KI-Widerspruch mit geprüfter Fundstelle. Nur der Prüfer
   verwirft den Befund. Neue Urteile „stimmt nicht“ und „unerheblich“ verlangen eine
   Begründung. Frühere Urteile bleiben gültig.

**Umgesetzt** und abgegrenzt in [Gegenprüfung und Abnahme](gegenpruefung.md).

## 99. Markierungen und Arbeitsanweisungen nach Änderungen
2026-12-26

**Entscheidung**

1. Markiert der Prüfer einen Widerspruch nachträglich als unerheblich, bleibt
   die zugehörige Arbeitsanweisung als frühere KI-Aussage getrennt sichtbar.
   Die App sperrt das Kopieren dieser Anweisung und kennzeichnet sie auch im
   Bericht. Andere gültige Anweisungen lassen sich weiter nutzen.
2. Fehlen einem Vorgabewiderspruch Fundstellen oder lässt sich eine davon
   keiner gelesenen Datei zuordnen, bleibt der Widerspruch offen. Die App
   nennt den fehlenden Beleg. Eine frühere, unvollständig gebundene Markierung
   bleibt mit ihrer Begründung sichtbar und zählt nicht.
3. Ändern sich die tatsächlich mitgesendeten Vorgaben oder der Auswahlhinweis
   aus GD0, veralten die Arbeitsanweisungen. Fehlt bei früheren Ergebnissen der
   Vergleichswert, bleiben sie als ungeprüft erhalten. Die App sperrt das
   Kopieren veralteter und ungeprüfter Anweisungen.

**Umsetzung**

Die Bindung an Lagebild und gesendete Dateien aus 45 gilt weiter. Die W-Nummern
gehören zur ursprünglichen Anfrage. Nimmt der Prüfer die Markierung zurück,
kann er die Anweisung wieder kopieren, sofern ihre Grundlage noch gilt.
Begründungen für Markierungen gehen nicht an das Modell.
Die Begründungen aus GD0 zählen, soweit sie im Auswahlhinweis stehen.

## 100. Neue Markdown-Dateien nach Annahme der Vorgabe
2026-12-26

Kommt nach der Annahme eine lesbare Markdown-Datei im Projektstamm hinzu, die
bei GD0 noch offen ist, veraltet die Annahme bereits beim erneuten Einlesen.
GD0 nennt jede offene Datei. Die bisherigen Aussagen und Urteile bleiben
erhalten. Ein früheres „erfüllt“ bei GD0 zählt nicht mehr.

Vor der erneuten Annahme nimmt der Prüfer die frühere Annahme zurück und
entscheidet über jede offene Datei. Für behaltene Dateien gelten die üblichen
Regeln zur Zerlegung. Auch wenn der Prüfer alle neuen Dateien mit Begründung
ausschließt, muss er GD0 nach der erneuten Annahme neu beurteilen.

## 101. Vorrang der Umfangsentscheidung bei der Sichtung
2026-12-26

1. Eine neu gestartete Sichtung darf frühere Einstellungen ersetzen. Ändert
   der Prüfer den Umfang während der Sichtung, bleibt die spätere Auswahl
   erhalten, auch bei Bearbeitung in einem zweiten Fenster. Der Plan bleibt
   sichtbar. Seine Übernahme erfordert einen Klick. Entscheidung 93 gilt weiter.
2. Die Sichtung zeigt die Struktur gewöhnlicher ausgeschlossener Ordner.
   Inhalte ihrer Builddateien entfallen. Sie werden als Lücke benannt.
   Für wieder aufgenommene Unterordner gilt die tiefste Ordnerregel (54).
   Ausgeschlossene Analysewerkzeuge erscheinen weiterhin nur im Werkzeughinweis (29).
3. Vom Plan angeforderte Dateien, die wegen eines Werkzeugausschlusses oder
   einer GD0-Entscheidung fehlen, erscheinen mit Grund getrennt von den
   behebbaren Lücken. Sie lösen keine Aufforderung zur Planübernahme aus.

## 102. Bestätigung vor dem Versand und Fortsetzen eines Laufs
2026-12-26

1. Ändert sich während der Wartezeit die bestätigte Grundlage, hält ainalyxr
   vor der Übergabe die betroffenen und die davon abhängigen Aufrufe zurück.
   Der Prüfer muss sie erneut bestätigen. Unabhängige Aufrufe laufen weiter.
   Bei Gruppenprüfungen zählt die jeweilige Frage. Ändert sich die Einteilung
   der Teile eines Lagebilds, betrifft das alle wartenden Teile der gemeinsamen
   Vorschau. Bereits übergebenes Material lässt sich nicht zurückholen (56).
2. Für das Fortsetzen gelten weiterhin die Bedingungen aus 89 und 90 zu Stand,
   Dateien, Umfang, Modellwahl, Sprache und Promptfassung. Zusätzlich müssen
   die bestätigte Zuordnung zu Teilen oder Gruppen, der mitgesendete Kontext
   und der Prüfmaßstab übereinstimmen. Änderungen am Sichtungsplan oder an GD0
   ohne Auswirkung darauf stehen dem Fortsetzen nicht im Weg. Ältere Läufe
   ohne diesen Nachweis bleiben sichtbar. Die offenen Anfragen müssen neu
   gestartet werden. Gespeicherte Ergebnisse bleiben erhalten.
3. Die ausdrückliche Freigabe möglicher Geheimnisse (20) gilt für die
   vollständige konkrete Anfrage einschließlich Kontext, Projekt und Modellwahl.
   Ändert sich die Anfrage, muss der Prüfer die Treffer erneut ausdrücklich
   freigeben, auch wenn sie an denselben Stellen stehen.

## 103. Gleichzeitige Änderungen bei Übersicht, Bericht und Urteil
2026-12-26

1. Ändert sich der fachliche Stand während des Aufbaus der Übersicht oder des
   Berichts, liest ainalyxr die Daten einmal vollständig neu. Die ausdrücklich
   gewählte Folgeprüfung und die Auswahl der Dateikommentare bleiben erhalten.
   Ändert sich der Stand beim zweiten Versuch erneut, bricht ainalyxr mit
   einem Hinweis ab. Eine bereits bei der Anfrage veraltete Ansicht oder ein
   Projektwechsel erfordert weiterhin eine Aktualisierung.
2. Für die Abgabe eines Urteils zählt die wirksame Prüfgrundlage. Eine Änderung
   an einer noch nicht übernommenen GD0-Frage lässt ein davon unabhängiges
   Urteil zu. Eine geänderte Auswahl, übernommene Anforderungen, eine andere
   Einstufung oder ein geänderter Prüfmaßstab erfordern eine aktuelle Ansicht.
   Die Prüfung der Journalrevision und der Schutz gleichzeitiger Bearbeitungen
   von GD0 bleiben erhalten. Urteile werden nie automatisch erneut abgegeben.

## 104. Projektöffnung, Notizkonflikte und Besuchsvergleich
2026-12-26

1. Fehlt bei einem neuen Projekt die Datei `project.json`, darf ainalyxr mit
   den Anfangswerten öffnen. Eine vorhandene unlesbare, beschädigte oder einem
   anderen Projekt zugeordnete Datei bricht das Öffnen mit einem konkreten
   Hinweis ab. Die Datei bleibt unverändert und das bisherige Projekt offen.
2. Beim Ändern und Löschen zählt die Fassung der einzelnen Notiz zu Beginn
   der Bearbeitung oder Löschbestätigung. Bei einem Konflikt lehnt ainalyxr
   den Vorgang ab, zeigt den Grund und lässt den Entwurf im Eingabefeld.
   Andere Notizen bleiben unabhängig bearbeitbar (34).
3. Kann der Dienst den Dateistand beim Öffnen nicht speichern, warnt er.
   Der nächste Vergleich nennt das Datum des letzten erfolgreich gespeicherten
   Stands. Fehlt ein lesbarer Vergleich, bleiben Änderungen unbekannt.
   Prüfstände und Urteile bleiben davon unabhängig (81).

## 105. Zeitpunkt der Sprachbindung
2026-12-26

1. Unmittelbar vor der ersten Übergabe eines geprüften Prompts an den
   KI-Client speichert ainalyxr die Projektsprache verbindlich (47).
   Die Warteschlange, lokale Vorprüfungen und das Laden eines Modells
   legen die Sprache noch nicht fest. Das gilt auch bei Abbruch, einer
   überholten Anfrage oder einer erreichten Laufgrenze vor diesem Schritt.
2. Ist inzwischen eine andere Sprache gebunden oder scheitert das Speichern,
   stoppt der Versand. Nach erfolgreichem Speichern bleibt die Sprache auch
   bei einem späteren Abbruch oder einer ausbleibenden Antwort gebunden.

## 106. Fachliche Unterstützung beim Prüfen
2026-12-26

**Teilweise umgesetzt.** Die thematische Hilfe ist für fünf Punkte verfügbar
(108). Das lokale Interview, Sachfragen und ihre Folgen für Urteile und
Abschluss sind mit 110 umgesetzt.
Die [Bestandsaufnahme](pruefablauf.md) und das [Konzept](pruefunterstuetzung.md)
beschreiben Stufen 1 und 2. Die Beispiele dort ändern keine Katalogregeln.

1. Der geführte Weg richtet sich zuerst an Entwickler, die Code lesen können.
   Erfahrung in Architektur, Sicherheit oder Compliance wird nicht vorausgesetzt.
   Fachfremde können Unterlagen vorbereiten und Fragen weitergeben.
2. Beim ersten Projekt wird ein geführter Einstieg angeboten. Danach lassen
   sich Hilfen je Thema ein- und ausblenden. Es gibt kein festes Erfahrungsprofil.
   Der Prüfmaßstab bleibt gleich.
3. Das Einstiegsinterview fragt lokal ohne Modell nach Einsatz, Daten, möglichen
   Schäden und Zuständigkeit. Es hilft beim Begründen, wählt keine Antworten vor
   und hält Unklarheiten fest. Die betroffene Festlegung bleibt dann offen.
4. Eine ausdrücklich festgehaltene, für das Urteil entscheidende Sachfrage
   verhindert „erfüllt“ am zugehörigen Punkt bis zur Klärung. Das Öffnen einer
   Hilfe hat keine Wirkung auf Urteile. Die Regeln für begründete Ausnahmen
   und Restrisiken bleiben bestehen.
5. Ein schon vorliegendes „erfüllt“ bleibt in diesem Fall als überholt erhalten.
   Nach der Klärung ist ein neues Urteil nötig. Ein darauf gestützter Abschluss
   braucht eine neue Entscheidung. Frühere Prüfstände bleiben unverändert.
6. Prüfbogen und PDF nennen betroffene Punkte, offene Folgen und nur freigegebene
   Kurzfassungen von Fragen. Der vollständige Verlauf bleibt lokal und gehört
   in das ausdrücklich erstellte Projekt-ZIP. Keine automatische Weitergabe an
   Modelle oder Dritte.

## 107. Testbelege, Weitergabe und Sachfragen
2026-12-26

**Ergänzung zu 106.** Das Journal kennt Belegverweise und Weitergaberegeln.
Sachfragen und Versandprüfung sind mit 110 umgesetzt. Strukturierte Testbelege sind mit 111 umgesetzt.

1. Bei allen elf Prüfpunkten der Belegart T setzt ein neues „erfüllt“ einen
   Testbeleg mit Quelle, geprüftem Stand und Ergebnis voraus. Ältere Urteile
   ohne nachweisbare Angaben bleiben als ungeprüft erhalten. Vor erneuter
   Verwendung sind sie neu zu beurteilen. ainalyxr führt keine Tests des
   geprüften Projekts aus (73).
2. Ist die Erlaubnis zur Weitergabe ausdrücklich ungeklärt oder verneint,
   stoppt nur der betroffene Versand. Lokales Lesen und Klären bleiben
   möglich. Jede Modellanfrage braucht weiterhin ihre Bestätigung und bei
   möglichen Geheimnissen die gesonderte Freigabe (20, 102).
3. Der Prüfer legt für jeden betroffenen Punkt fest, ob eine Sachfrage
   entscheidend ist. Klärung oder Herabstufung erfordern eine Begründung und
   gegebenenfalls einen Nachweis. Eine KI-Antwort erledigt die Frage nie
   automatisch. Für überholte Urteile gilt weiterhin 106.

## 108. Verstehen, Lernen und Anwenden
2026-12-26

**Umgesetzt.** Die fünf ersten Beispiele wurden mit 112 auf den Katalog
ausgeweitet. Die Erprobung ist davon getrennt.
Die [Architektur der Prüfunterstützung](pruefunterstuetzung-architektur.md)
beschreibt den Stand und die geplanten Erweiterungen. Die Regeln ergänzen 106 und 107.

1. „Verstehen“ erklärt direkt an der Frage, „Lernen“ öffnet einen Lesebereich
   mit Beispielen, „Anwenden“ führt ins eigene Projekt und zurück. Prüfpunkt,
   Fundstelle und Entwurf bleiben beim Wechsel erhalten. Ein Themenverzeichnis
   im Handbuch macht die Hilfen unabhängig vom aktuellen Schritt zugänglich.
2. „Anwenden“ nutzt zunächst vorhandene Fakten, Fundstellen, KI-Aussagen und
   die bestehenden Rückfragen. Es funktioniert ohne neuen Aufruf. Es gibt
   in der ersten Ausbaustufe keinen eigenen KI-Aufruf für Erklärungen.
3. Vom Interview werden nur bewusst übernommene Projektangaben und Sachfragen
   gespeichert. Freie Entwürfe bleiben im Fenster. Vor dem Verwerfen warnen,
   vor der Übernahme auf die Aufnahme in das Projekt-ZIP hinweisen.
4. Eine ausdrücklich offene oder verneinte Weitergabe gilt je Projekt für alle
   Empfänger oder einen bestimmten Anbieter und Zugang, für alle Inhalte oder
   benannte Materialarten. Zweifel an der Zuordnung vor dem Senden klären.
5. Ein Testbericht kann Quelle und geprüften Stand für mehrere Punkte liefern.
   Bereich und Ergebnis sind je Punkt anzugeben. Der Prüfer muss den Beleg für
   diesen Bereich und Stand ausdrücklich als tragfähig beurteilen. Ungeklärte
   Widersprüche, Fehlschläge oder Lücken im entscheidenden Bereich schließen
   „erfüllt“ aus. Bei Änderungen nur betroffene Urteile neu prüfen (92).
6. Jede neue Ausgabe prüft die heute gültige Freigabe des Wortlauts für
   die damalige Frage. Ohne Freigabe erscheinen nur betroffene Punkte und
   Auswirkungen. Die Historie und bereits erzeugte Dateien bleiben unberührt.
7. Betrifft eine entscheidende Sachfrage eine frühere Einstufung, bleibt der
   bisherige Plan mit Warnung lesbar. Vor „Darf“ muss die betroffene Festlegung
   erneut bestätigt oder geändert werden. Unabhängige Prüfarbeit bleibt möglich.
8. Eine Klärung ist bei Änderung ihrer konkreten Grundlage neu zu prüfen.
   Ohne Vergleichsnachweis gilt sie als ungeprüft. Ein ähnlicher Name allein
   rechtfertigt keine Übertragung auf einen anderen Punkt.

## 109. Dauerhafte Übernahme, Freigabe je Fragefassung und Druck
2026-12-26

Ergänzung zu 103, 106 und 108.

1. B stellt Journal und getrennte Lesewege bereit. Mit C ist die Übernahme
   in App und Dienst zusammen mit den fachlichen Schutzmaßnahmen verfügbar.
2. Die Freigabe gilt für den genauen Kurztext einer bestimmten Fragefassung.
   Eine neue Fassung braucht eine eigene Freigabe. Die bisherige Freigabe bleibt
   bis zum ausdrücklichen Widerruf für die frühere Fassung gültig. Ein Widerruf
   wirkt auch bei der erneuten Ausgabe eines früheren Abschlusses.
3. Ändert sich die Ausgabegrundlage während der Vorbereitung oder bei der letzten
   Prüfung vor Druck oder PDF, stoppt die Ausgabe mit einem Hinweis. Das erneute
   Lesen nach 103 bleibt möglich. Für die Ausgabe muss der Prüfer den aktuellen
   Stand prüfen und den Druck oder die PDF-Erzeugung ausdrücklich neu starten.
   Bereits an den Druckweg übergebene Inhalte lassen sich nicht zurückrufen.

## 110. Klärung, erneute Bestätigung und Weitergabe
2026-12-26

Ergänzung zu 106 bis 109 für Arbeitspaket C.

1. Vor der ersten Festlegung hält eine entscheidende Sachfrage die betroffene
   Bestätigung oder Festlegung offen. Andere Angaben bleiben bearbeitbar. Ein
   bestehender Plan bleibt mit Warnung lesbar.
2. Nach der Klärung bestätigt der Prüfer den gespeicherten Wert im Klärungsdialog
   ausdrücklich. Bei Änderungen benutzt er zuerst die normale Neueinstufung
   und bestätigt dann den neuen Stand. Bis dahin bleibt „Darf“ gesperrt.
3. Der Prüfer wählt je Bezug Dateien, den gesamten Prüfbereich oder eine externe
   Auskunft mit Quelle und bei Bedarf verwendete Projektangaben. Ziel und
   Prüfmaßstab zählen immer zum Vergleich.
4. Eine neue Fragefassung öffnet die bisherigen Bezüge erneut. Entscheidende
   Bezüge bleiben bis zur Klärung oder begründeten Herabstufung entscheidend.
   Weitere Bezüge sind möglich. Die früheren bleiben im Verlauf.
5. Für Beschränkungen zählt die lokal erkennbare Anbindung je Anbieter.
   Keine Kontodaten speichern. Unklare Zugänge beim selben Anbieter
   zurückhalten. Materialarten getrennt beurteilen und bei früheren Aussagen
   Auszüge unklarer Herkunft berücksichtigen.

## 111. Tragfähigkeit, Abdeckung und Verwendung von Testergebnissen
2026-12-26

Ergänzung zu 92, 107 und 108 für Arbeitspaket D.

1. Mehrere Testbelege je T-Punkt sind möglich. Der Prüfer beurteilt die
   Tragfähigkeit jedes Ergebnisses und bestätigt bei „erfüllt“ ausdrücklich
   die Abdeckung des gesamten maßgeblichen Bereichs. Fehlschläge, Lücken und
   Widersprüche sind vorher begründet auszuräumen oder zu ersetzen.
2. Der Prüfer gleicht den Teststand mit dem geöffneten Projekt ab und wählt
   je Ergebnis Dateien oder den ganzen Prüfbereich. Maßstab und Leselücken
   zählen mit. Ein gleicher Buildname genügt nicht.
3. Prüfbogen und PDF zeigen nur Kennungen, Fassungen, Ergebnisart, Bewertung,
   Abdeckung und Lücken. Quelle, Standbezeichnung und Freitexte bleiben im
   Arbeitsstand und im ausdrücklich erstellten Projekt-ZIP.
4. Eine konkrete Behebung kann der Prüfer mit Begründung und einem aktuellen,
   tragfähigen Ergebnis desselben Punkts bestätigen. Ändert sich dessen
   Grundlage, wird die Behebung erneut offen. Die bisherigen Belegarten bleiben
   möglich. Das Punkturteil erfordert seine eigene Prüfung.
5. Die Änderung oder Entfernung eines vorhandenen Belegs überholt auch ein
   „nicht anwendbar“ oder ein angenommenes Restrisiko und den Abschluss.
   Beide Ausnahmen bleiben mit neuer Begründung ohne positiven Test möglich.
6. Bei einer Klärung kann ein aktuelles, tragfähiges Ergebnis desselben Punkts
   als Nachweis dienen. Bei geänderter Grundlage ist die Klärung erneut zu prüfen.

## 112. Hilfen für den ganzen Katalog und Erprobung
2026-12-26

Ergänzung zu 106 und 108 für Stufe 5.

1. Alle 41 festen Prüfpunkte und GD0 erhalten Verstehen, Lernen und Anwenden.
   Für einzelne GD-Anforderungen und EN-Punkte gibt es jeweils eine gemeinsame
   Verfahrenshilfe. Der konkrete Wortlaut und Maßstab im Projekt bleiben
   maßgeblich. Auch kritische Entscheidungen vor und nach der Punktprüfung
   werden erklärt.
2. Der Werkstattauftrag führt durch die Beispiele. Pro Thema ändert sich
   eine Annahme. Eine weitere Aufgabe dient der Übertragung. Wo die Werkstatt
   nicht passt, kann ein zweites Beispiel verwendet werden.
3. Die Übungen laufen lokal und die Auflösung öffnet sich erst auf Wunsch.
   Keine Telemetrie und keine Punktzahl. Die [moderierte Erprobung](erprobung.md)
   wird mit erfundenem Material vorbereitet. Echte Beobachtungen werten wir
   später gemeinsam aus.
4. Die Hilfen zu SC1 bis SC3 beziehen alle tatsächlich verwendeten direkten
   und indirekten Pakete ein. Entwicklung, Build, Test und ausgeliefertes
   Produkt getrennt betrachten. Ein Listeneintrag allein belegt keine Nutzung.

**Stand.** Die Texte sind in beiden Sprachen in der App und wurden
[intern gegengelesen](hilfen-pruefung.md). Die unabhängige
fachliche Gegenlese und die Erprobung mit Anwendern stehen aus.

## 113. Offene Festlegungen und Texte bei der Sichtung
2026-12-26

Ergänzung zu 11, 55, 67, 101, 102 und 110.

1. „Nächster Schritt“ nennt offene Festlegungen zu Rahmen und Einstufung
   getrennt von den Pflichtpunkten. Sobald alle Pflichtpunkte beurteilt
   sind, führt die Leiste direkt zur Klärung oder Bestätigung. Sie nennt
   auch weiterhin entgegenstehende Punkturteile. „Darf nicht“ und
   unabhängige Prüfarbeit bleiben möglich.
2. Vor dem Senden der Sichtung zeigt die Bestätigung alle tatsächlich
   einbezogenen Vorgabe- und Buildtexte mit Pfad und Kürzungsstatus.
   Empfänger und bestehende Weitergabesperren bleiben sichtbar.
   Die Auswahl des Materials und die Freigaberegel ändern sich dadurch nicht.

Der [Erstdurchlauf](erstdurchlauf.md) prüft beide Entscheidungen.

## 114. Übungsmodus und Urteilshilfen
2026-12-27

Ergänzung zu 106, 108 und 112. Die sechs Festlegungen gelten für das
[Fachkonzept](uebungsmodus.md). Der [Architekturentwurf](uebungsmodus-architektur.md)
beschreibt eine mögliche Umsetzung. Die Funktionen sind noch nicht gebaut.

1. Alle drei Fälle werden fachlich ausgearbeitet. Zuerst wird die Werkstatt
   vollständig durchspielbar gemacht und erprobt. Dokumentenverarbeitung und
   verteiltes Bestellsystem folgen auf derselben Grundlage.
2. Lernende entscheiden frei. Die Übung zeigt eine vorbereitete Aussage nur
   bei passender Frage und Prüfgrundlage. Andernfalls erklärt sie die Lücke
   und den Rückweg. Unabhängige lokale Prüfarbeit bleibt möglich.
3. In echten Projekten sind Begründungshilfen und die sachliche Durchsicht
   vor dem Abschluss freiwillig. Bestehende Sperren und Begründungspflichten
   gelten unverändert. Es entstehen keine zusätzlichen Sperren.
4. Übungsversuche werden getrennt von echten Projekten lokal gespeichert.
   Sie lassen sich fortsetzen und einzeln löschen. Der als Übung gekennzeichnete
   Prüfbogen bleibt in der App. Vorerst gibt es dafür weder PDF noch ZIP.
5. Die Musterprüfung steht je Thema nach dem eigenen Versuch oder vorab auf
   ausdrücklichen Wunsch bereit. Der Vergleich zeigt Begründungen, vertretbare
   Alternativen und Lücken. Es gibt keine Punktzahl und keine Übernahme
   eines Musterurteils.
6. In echten Projekten bleiben private Überlegungen als Entwurf im Fenster.
   Nur die ausdrücklich übernommene Begründung wird mit dem Urteil gespeichert.
   Vor der Übernahme zeigt die App den Wortlaut und weist auf die Ausgabe im
   Bericht und im ausdrücklich erstellten Projekt-ZIP hin.

## 115. Werkstattauftrag der Stufe A
2026-12-27

Ergänzung zu 114 für den erfundenen [Werkstattfall W/1](werkstatt/redaktion.md).
Die drei Festlegungen gelten für die Übung. Die prüfende Person fällt
weiterhin alle Urteile selbst.

1. Am Einzelplatz darf die Komponente Erfolg erst melden, wenn die Nummer
   dauerhaft gespeichert und nach einem regulären Neustart wieder lesbar
   ist. Der belegte falsche Erfolg bei Schreibschutz verletzt die tragende
   Anforderung GD1. Der fehlgeschlagene Test des aktuellen Stands betrifft
   zusätzlich TE3. Liegt nur ein Bericht zur Vorversion vor, bleibt TE3
   offen. Der Fehler im aktuellen Code bleibt für GD1 belegt.
2. Der Einzelplatz wird bis zur Abschlussentscheidung geprüft. Die
   [Leitstelle](werkstatt/leitstelle.md) ist eine eigene Transferaufgabe
   zu Löschung und dauerhaften Kopien mit eigener Auflösung. Sie endet
   ohne Entscheidung über den Einsatz des Gesamtsystems.
3. Auf Nachfrage benennt die Projektverantwortliche Empfänger, Zugang
   und erlaubtes Material. In der Gegenprobe sind Struktur und Dateinamen
   erlaubt, Dateitexte und Auszüge gesperrt. Die Lernenden prüfen jede
   Vorschau daran. Sämtliche Unterlagen bleiben lokal.

## 116. Freiwillige Urteilshilfe und Durchsicht
2026-12-27

Ergänzung zu 114 für Stufe B.

1. Direkte Urteile bleiben möglich. „Urteil begründen“ bietet getrennte
   Felder für private Überlegungen und einen eigenen Grund für den Bericht.
   Die Vorschau zeigt Ziel, Urteil, vollständigen Wortlaut und Ausgabewege.
   Erst nach Bestätigung wird der Grund zusammen mit dem Urteil gespeichert.
2. Nach einer Änderung des Arbeitsstands bleibt der Entwurf am ursprünglichen
   Gegenstand. Vor der Übernahme sind die erneute Prüfung am aktuellen Stand
   und eine neue Vorschau erforderlich. Bei einem Konflikt bleibt der Text
   erhalten.
3. Die aufklappbare Durchsicht vor dem Abschluss zeigt die Sperren der
   Freigaberegel, Ausnahmen und Restrisiken sowie konkrete Lücken und offene
   informierende Punkte. Sie führt zu den betroffenen Stellen. Sie hat
   keine eigene Sperrwirkung.
4. Eine geänderte gespeicherte Begründung eines Befundurteils erfordert
   ebenso wie die eines Punkturteils eine neue Abschlussentscheidung.
   Das gilt auch bei unverändertem Urteil. Frühere Prüfstände bleiben erhalten.
5. Die privaten Überlegungen bleiben auch nach dem Speichern des Urteils im
   Fenster. Vor dem Verwerfen oder Verlassen des Projekts mit offenen
   Entwürfen wird gewarnt. Private Texte verlassen das Fenster nicht.

## 117. Vorbereitung der öffentlichen Quelltext-Alpha
2026-12-27

Ergänzung zu 71. Die Freigabe zur Veröffentlichung steht aus.

1. Das bisherige Repository bleibt als privates Archiv erhalten. Die
   öffentliche Fassung erhält eine eigene Historie mit neuem Startcommit
   und der GitHub-Noreply-Adresse des Maintainers.
2. Zunächst nur Quelltext mit geprüftem Bauweg für macOS anbieten.
   Keine fertigen App-Downloads. Windows und Linux als ungeprüft kennzeichnen.
3. Das ältere Stockroom-Beispiel bleibt intern. Die zweisprachigen
   [Werkstattunterlagen](werkstatt/auftrag.md) gehören zum Quelltext.
   Der interaktive Simulationsmodus steht noch aus.
4. Die bisherige Gestaltung erhalten und die Nutzungsrechte vor der
   Freigabe prüfen. Bleiben die Rechte an der Wortmarke ungeklärt, in
   der öffentlichen Fassung nur das gesondert geprüfte Icon verwenden.
5. Jede Paketmeldung für ihren tatsächlichen Einsatz prüfen. Hohe und
   kritische Meldungen vor der Freigabe beheben oder jeweils mit Beleg
   und ausdrücklicher Risikoentscheidung klären. Die übrigen Meldungen
   dokumentieren und nachverfolgen.

**Beim Start der Quelltext-Alpha.** Auf der Startseite der App, im Infofenster
und im PDF ersetzte das Icon aus Punkt 4 die Wortmarke aus 48 und 76.

**Nachtrag vom 31.12.2026.** Für die deutsche und die englische README
hat der Maintainer die Originalwortmarke als PNG für helle und dunkle
Hintergründe freigegeben. Die SVG-Konturen der Wortmarke bleiben außerhalb
des öffentlichen Repositorys.

**Nachtrag vom 01.01.2027.** Die Startseite und „Über ainalyxr“ zeigen
jetzt dieselben beiden PNGs wie die READMEs. Maßgeblich ist die helle
oder dunkle Darstellung der App, auch wenn sie der Systemeinstellung
folgt. Das weiße PDF-Deckblatt verwendet immer die dunkle Schrift.
Die App benötigt dafür weder eine Netzwerkverbindung noch die Dateien
aus dem Dokumentationsordner zur Laufzeit. App-Icon und Browser-Symbol
bleiben unverändert.

## 118. Umgebungsvorgaben in Modellanfragen
2026-12-27

Präzisiert 28 und ergänzt 110. Die frühere pauschale Aussage, ein Modell
erfahre nichts über die Zielumgebung, gilt für EN-Fragen nicht.

1. Umgebungsvorgaben bilden eine eigene Materialart. Vor dem Senden
   die betroffenen EN-Punkte mit ihrem Wortlaut zeigen. Das vollständige
   Umgebungsbild bleibt lokal.
2. Die Weitergaberegeln für jede betroffene Anfrage anwenden, auch bei
   Gruppen, Rückfragen und Gegenprüfungen. Die gesonderte Freigabe
   möglicher Geheimnisse bleibt erforderlich.
3. Frühere Sperren für Vorgaben gelten bis zur begründeten Aufhebung
   auch für Umgebungsvorgaben. Bei neuen Regeln kann der Prüfer beide
   Materialarten getrennt wählen. Der ursprüngliche Verlauf bleibt erhalten.

**Umsetzung.** Auch die eingebauten SN-Punkte gehören zur Gruppe EN.
Lagebild und Dateikommentare erhalten weiterhin keine Punkte dieser
Gruppe als Prüfmaßstab. Frühere Aussagen mit unklaren Auszügen
werden wie unter 110 vorsichtig behandelt.

## 119. Einstieg in die Quelltext-Alpha und vertrauliche Meldungen
2026-12-27

Ergänzt 71 und 117. Die Veröffentlichung braucht weiterhin einen eigenen Auftrag.

1. Im Mittelpunkt steht die Frage, wie Entwickler KI-generierte Software
   verstehen und ihre eigene Entscheidung zum Einsatz begründen können.
   Mit dem [Werkstattauftrag](werkstatt/auftrag.md) ohne Modellkonto einsteigen.
2. `reitboeck/ainalyxr` ist für die öffentliche Fassung vorgesehen. Das
   bisherige Repository erst auf gesonderten Auftrag umbenennen und
   privat lassen. Bis dahin relative Projektverweise verwenden.
3. Für vertrauliche Sicherheitsmeldungen vor der Freigabe zusätzlich zur
   privaten GitHub-Meldung eine eigene Projektadresse einrichten und testen.
   Erst nach erfolgreicher Prüfung in beiden Sicherheitsrichtlinien nennen.

## 120. Kranich als erste interaktive Übung
2026-12-28

Ergänzt 114 und 115 und ändert die Reihenfolge. Kranich ist die erste
spielbare Vertiefung. Die Werkstatt bleibt als vollständige Prüfung geplant.

1. Vom Start in eine getrennte Übungsansicht wechseln und zur bisherigen
   Arbeit zurückkehren. Reale Projekte und laufende Aufträge bleiben unberührt.
   Keine Ausführung, Modellaufrufe, Exporte, Punktzahl oder Telemetrie.
2. Deutsch und Englisch haben eigene Quellen. Übernommene Arbeit lokal
   speichern, einschließlich der Markierungen für konkrete Fundstellenhilfen
   und geöffnete Auflösungen je Thema und Stand. Entwürfe im Fenster halten und
   vor Verlust warnen. Denkfrage, Methode und Fundstelle sind einzeln erreichbar.
   Fehlt Material, zuerst eine gezielte Nachfrage anbieten.
3. Der echte Katalog folgt den eigenen Antworten. Löschung und Anzeige vertiefen,
   weitere Punkte offen lassen. Eigene Prüfaufträge mit Bezug auf die Vorgabe
   zulassen. Vorbereitete Aussagen erfordern die passende Grundlage.
4. Jede begründete Einschätzung erhalten. Aussagekraft der Belege, Lücken und
   Widersprüche getrennt zeigen. Auflösung nur auf Wunsch. Keine Gesamtfreigabe.
5. K2 und K3 beginnen mit einem gewählten eigenen Prüfstand. Ältere Stände
   bleiben lesbar. K2 vor K3 begründet beenden. Erst nach begründetem Ende
   von K3 die freiwillige Gegenprobe X als eigenen Versuch ohne Übernahme
   früherer Ergebnisse, Hilfemarkierungen oder Urteile anbieten.

## 121. Belege und nachträgliche Hilfe bei Kranich
2026-12-28

Ergänzung zu 120 nach dem [Durchlauf](kranich-pruefung.md).

1. Zum Befund den untersuchten Weg wählen. Nur ein passender Nachtest
   kann seine Behebung bestätigen. Gegenbelege auf diesem Weg offen zeigen.
   Eine unzureichend gestützte Einschätzung bleibt erhalten.
2. Je Ergebnis den vollständigen Prüfbereich oder die maßgeblichen Auszüge
   zuordnen. Abweichende Zuordnungen mit Begründung bewahren und als
   prüfbedürftig kennzeichnen.
3. Am Urteil die damalige Belegprüfung mit ihren Lücken festhalten und
   spätere Änderungen getrennt zeigen. Neue Einschätzungen ausdrücklich abgeben.
4. Eine Auflösung oder verfügbare Fundstellenhilfe kann erstmals an einem
   früheren Prüfstand geöffnet werden. Den Vermerk je Lieferung beim Versuch
   speichern. Der Prüfstand und die damaligen Belege bleiben unverändert.
5. X ist eine kurze Gegenprobe mit den gelieferten Unterlagen, eigener
   Testbewertung, Urteil, Bogen und Hilfen. Einstufung und GD0 entfallen.

## 122. Verständliche Namen in der Oberfläche
2026-12-28

**Reguläre Prüfung und Kranich umgesetzt (A bis C).** Die Erprobung mit
Erstnutzern steht aus. Ergänzt 44, 58,
120 und 121. Siehe [Anzeigenamen und Verweise](sprachen.md#anzeigenamen-und-verweise).

1. Im normalen Arbeitsweg tragen Gegenstände verständliche Namen. Interne
   Kennungen erscheinen bei Bedarf ergänzend in Details, Verweisen und Berichten.
   Die Kennungen selbst und die Zuordnung gespeicherter Ergebnisse bleiben bestehen.
2. Die sechs Schritte der regulären Prüfung bekommen kurze, verständliche Namen.
   Schaltflächen benennen die Handlung. Fachbegriffe werden dort erklärt, wo
   jemand sie für sein Urteil braucht.
3. Kranich führt als zusammenhängender Auftrag durch drei Lieferungen. Jede
   trägt den Namen ihrer Aufgabe. Die freiwillige Gegenprobe ist eine eigene
   Übergabe zur gleichen Softwareversion mit anderen Unterlagen.
4. „Einsatz erlauben“ und „Einsatz ablehnen“ bezeichnen die Handlungen der
   prüfenden Person. Die App zeigt vorher gesondert, ob die Voraussetzungen
   erfüllt sind. Bestehende Urteile und frühere Entscheidungen bleiben erhalten.
5. Die Aufgabe steht über der Gruppe von Prüfpunkten. Etablierte Fachbegriffe
   bleiben in der Erklärung und über die Suche zugänglich.
6. In Kranich erhalten die unveränderten Originalunterlagen verständliche
   Titel und Erklärungen in der umgebenden Oberfläche. Eine überarbeitete
   Ausgabe des Materials erfordert eine eigene Entscheidung.

Für Kranich gelten zwei weitere Festlegungen.

- „Verweise im Original“ führt zu den bereits verfügbaren Unterlagen und
  Testergebnissen des geöffneten Prüfstands. Die Auswahl öffnet die Quelle.
  Ein später angeforderter Bericht bleibt außerhalb dieses Prüfstands.
- Testgegenstand und dokumentierte Softwareversion stehen auch in der
  Gegenprobe neutral nebeneinander. Erst nach der eigenen Bewertung weist die
  App auf einen Widerspruch hin.

Die übrigen einzelnen Formulierungen sind redaktionelle Vorschläge.

Für die Erprobung der neuen Bezeichnungen gelten zwei Festlegungen.

- Für die reguläre Prüfung und für Kranich nehmen jeweils andere Erstnutzer teil.
- Bei der Auswertung haben Fehlschlüsse Vorrang, die sich auf die Weitergabe von Daten, die Beurteilung von Belegen oder die Einsatzentscheidung auswirken können. Such- und Leseschwierigkeiten getrennt erfassen.

## 123. Reguläre Erstprüfung und vollständige Werkstatt
2026-12-28

**Fachlich festgelegt, Umsetzung und Erprobung stehen aus.** Ergänzt 94,
114 bis 116 und 120 bis 122. Die [Werkstatt](werkstatt/pruefweg.md)
ist die freiwillige Einführung. Kranich und die Projektarbeit bleiben
direkt erreichbar.

1. Ungeübte Erstnutzung und Übertragung nach der Werkstatt getrennt
   beobachten. Die reguläre Erprobung verwendet ein unbekanntes Projekt
   mit anderem Fehlerbild. Die beiden Wege am selben Lernenden sind keine
   zwei Erstbeobachtungen.
2. In einem getrennten Testprofil den normalen Projektweg mit erfundenem
   Material, passenden vorbereiteten Antworten und den üblichen Vorschauen
   und Bestätigungen erproben. Kein Versand. Die Folgeprüfung geht von
   einem selbst gewählten eigenen Prüfstand aus.
3. Nur im regulären Testprofil den echten PDF-Weg prüfen. Jede Seite als
   erfundenen Testfall kennzeichnen. Nur vorübergehend im Sitzungsordner
   ablegen, beim Beenden entfernen und nicht weitergeben.
4. Eine begründete Einschätzung in der Werkstatt auch bei einer Sperre
   erhalten. Nur nach den regulären Regeln zulässige Handlungen als
   Übungsurteil oder Übungsentscheidung übernehmen. Lücken erklären,
   das Muster nur auf Wunsch zeigen. Ausschließlich lokaler Übungsbogen.
5. Die korrigierte Werkstattfassung unabhängig ab dem Auftrag prüfen.
   Keine Übernahme früherer Urteile. Die neue Lieferung des regulären
   Falls dagegen mit dem bisherigen Stand vergleichen und neu entscheiden.
6. Für die reguläre Erprobung gilt ein eigener Zielumgebungskatalog im
   Testprofil. Programmverhalten und betriebliche Einsatzbedingungen
   werden getrennt belegt und beurteilt. Die regulären Regeln für
   Ausnahmen und Restrisiken gelten weiter.

Die konkrete Aufgabenstellung und die Kontrollfälle der regulären
Erprobung bleiben intern, damit die erste Beobachtung aussagekräftig bleibt.

## 124. Austausch und Entscheidungen im Projekt
2026-12-29

Ergänzt 71 und 119. Die folgenden Regeln betreffen die Zusammenarbeit
an ainalyxr. Die Entscheidung über den Einsatz einer geprüften Software
bleibt beim Prüfer.

1. [GitHub Discussions](../../../SUPPORT.de.md) bündelt Bedienungsfragen,
   fachliche Gegenbeispiele und Erfahrungen mit erfundenem Material.
   Konkrete Fehler und Vorschläge gehen in Issues. Hilfe ist freiwillig,
   ohne feste Antwortzeit.
2. Vor Öffnung der Community einen eigenen vertraulichen Projektkontakt
   für [Verhaltensmeldungen](../../../CODE_OF_CONDUCT.de.md) und allgemeines
   Feedback einrichten und testen. Bis dahin den fehlenden Weg benennen.
   Bei möglichem Missbrauch durch die Projektleitung auf die direkte
   Meldung an GitHub hinweisen. Sicherheitsmeldungen bleiben getrennt
   nach 119.
3. Nach offener Diskussion entscheidet der Maintainer über
   [Beiträge](../../../CONTRIBUTING.de.md) und Entwicklungsrichtung.
   Wesentliche Entscheidungen werden auf Deutsch und Englisch begründet.
   Keine Abstimmungen, Fristen oder zusätzlichen Freigaberollen.

So können Teams auch eine einzelne Frage beisteuern, ohne dass wir
eigenen Support mit festen Reaktionszeiten organisieren müssen.

## 125. Automatische Prüfungen für die Quelltextfassung
2026-12-29

Ergänzt 117 und 119. Eine automatische Prüfung erteilt keine Freigabe.

1. Im privaten Archiv bleibt der GitHub-Workflow eine inaktive Vorlage.
   Erst in der getrennten Quelltextfassung liegt er am aktiven Pfad.
   Die Jobs laufen nur bei öffentlicher Sichtbarkeit. Vor der ersten
   Veröffentlichung müssen wir den ausgewählten Stand lokal prüfen.
2. Bei Pull Requests nach `main` und bei Änderungen auf `main` prüfen wir
   auf Macs mit Apple Silicon den Bau, die Tests und die Dokumentation.
   Dafür genügt eine Node-Version. Vor einer Veröffentlichung prüfen wir den
   vorgesehenen Stand mit beiden erprobten Node-Versionen und der
   Desktop-Abnahme in beiden Sprachen einschließlich der PDF-Inhalte.
3. Den vorgesehenen Paketbestand prüfen wir vor jeder Veröffentlichung
   und nach der ersten Freischaltung zusätzlich wöchentlich.
   Die Paketquelle erhält Paketnamen und Versionen. Hohe und kritische
   Meldungen sowie nicht durchführbare Abfragen lassen den Lauf scheitern.
   Geringere Meldungen bleiben sichtbar und werden nachverfolgt.
   Für Risikoentscheidungen gilt weiterhin 117.

Die [Prüfanleitung](qualitaet.md) beschreibt die Nachweise und Grenzen.

## 126. Auftritt der ersten Quelltext-Alpha
2026-12-29

Ergänzt 119, 124 und 125. Die Umsetzung auf GitHub braucht einen
eigenen Auftrag.

1. Die englische Kurzbeschreibung stellt ainalyxr als offenes Lernprojekt
   vor. Die lokale App macht das Prüfen einer Zusage am Code erlebbar.
2. Die englische Vorschau „Understand what the AI built.“ zeigt das
   geprüfte Icon und die drei Ebenen Fakten, KI-Aussagen und eigenes
   Urteil. Eine deutsche Fassung steht zusätzlich bereit.
3. Für die erste Quelltext-Alpha ist eine Vorabversion mit dem Tag
   `v0.1.0-alpha.1` am gesondert geprüften und bestätigten Commit der
   neuen Fassung vorgesehen. Die Versionshinweise erscheinen auf Englisch
   und Deutsch. Wir bieten dafür keine fertigen App-Pakete an.

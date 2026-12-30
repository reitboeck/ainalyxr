# Handbuch zu ainalyxr

[English](../en/user-guide.md) | [Deutsch](handbuch.md)

Dieses Handbuch beschreibt ainalyxr so, wie es gebaut ist: was jeder Schritt tut, was wann an ein Modell geht, was ainalyxr selbst liest und was bei dir bleibt. Es ist für Entwickler, die Software prüfen, die ein KI-Agent geschrieben hat. Wo dich eine Regel überraschen könnte, steht dabei, warum es sie gibt. Die Gründe hinter dem Entwurf im Ganzen stehen in den [technischen Entscheidungen](technik/entscheidungen.md).

Rechne mit Aufwand. Ein echtes Review kostet Token und vor allem deine Zeit, ein Audit in der Gesamtbetrachtung noch mehr, gerade wenn der Code in ein Unternehmensnetz soll. ainalyxr macht diesen Aufwand planbar und belegbar; die KI nimmt ihn dir nicht ab. Warum, steht ausführlich unter [Ein Review bleibt Arbeit](../../README.de.md#ein-review-bleibt-arbeit).

## Inhalt

- [Kranich](#kranich)
- [Was ainalyxr ist und was nicht](#was-ainalyxr-ist-und-was-nicht)
- [Drei Arten von Aussagen](#drei-arten-von-aussagen)
- [Begriffe](#begriffe)
- [Installieren und starten](#installieren-und-starten)
- [Modelle und Agenten anbinden](#modelle-und-agenten-anbinden)
- [Das Fenster im Überblick](#das-fenster-im-überblick)
- [Ein Projekt öffnen](#ein-projekt-öffnen)
- [Der Ablauf einer Prüfung](#der-ablauf-einer-prüfung)
- [Einstieg und Sachfragen](#einstieg-und-sachfragen)
- [Einsatz und Risiken](#einsatz-und-risiken)
- [Prüfumfang](#prüfumfang)
- [Projektüberblick](#projektüberblick)
- [Prüfplan](#prüfplan)
- [Der feste Katalog](#der-feste-katalog)
- [Prüfpunkte](#prüfpunkte)
- [Die Vorgabe zerlegen und annehmen](#die-vorgabe-zerlegen-und-annehmen)
- [Entscheidung](#entscheidung)
- [Der Betrachter](#der-betrachter)
- [Notizen](#notizen)
- [Analysen, Meldungen und Abbrechen](#analysen-meldungen-und-abbrechen)
- [Was an ein Modell geht](#was-an-ein-modell-geht)
- [Schätzung, Grenzen der Modelle und Verbrauch](#schätzung-grenzen-der-modelle-und-verbrauch)
- [Bericht als PDF](#bericht-als-pdf)
- [Frühere Prüfdaten unter Linux](#frühere-prüfdaten-unter-linux)
- [Zuletzt geöffnete Projekte, Export und Löschen](#zuletzt-geöffnete-projekte-export-und-löschen)
- [Sprachen und Farbschemata](#sprachen-und-farbschemata)
- [Der Datenordner](#der-datenordner)
- [Katalog einer Zielumgebung](#katalog-einer-zielumgebung)
- [Grenzen: was nicht untersucht wird](#grenzen-was-nicht-untersucht-wird)
- [Fehlersuche](#fehlersuche)
- [Glossar](#glossar)

## Kranich

Öffne **Übung · Kranich** oben in der App. Wähle Deutsch oder Englisch für deinen Versuch. Beide Ausgaben haben eigene verbindliche Texte. Der Fall ist erfunden und bleibt lokal. Du brauchst weder einen Projektordner noch ein Modellkonto. Ein geöffnetes Projekt bleibt im Hintergrund. Bereits gestartete Aufträge laufen weiter.

1. **Die Kundenfrage prüfen.** Ein Kunde fragt nach seinem Lieferhinweis. Lies die erste Anfrage und öffne den **Bericht zu den ersten beiden Tests**. Wähle unter **Unterlagen** den Quelltext der Tests und unter **Daneben lesen** den Bericht. Was haben die Tests tatsächlich gemessen? Welche Beobachtung würde deine Vermutung widerlegen? Unter **Nachfragen** kannst du einzelne Auskünfte, Berichte und vorbereitete KI-Aussagen anfordern.
2. **Den Prüfplan vorbereiten.** Unter **Umfang und Vorgaben** wählst du Auszüge und die Markdown-Dateien im Hauptordner. Prüfe, ob sie den Auftrag abdecken. Du kannst einen Vorschlag für einzelne Prüfaufträge begründet übernehmen oder eigene Fragen mit Zeilenbezug formulieren. Bei einer abweichenden Grundlage fehlen gegebenenfalls vorbereitete Aussagen. Unter **Prüfplan** siehst du vor der Wahl, welche Folgen deine Antworten haben. Lass Ungeklärtes offen.
3. **Prüfen.** Ordne unter **Testbelege** jedem Ergebnis die geprüften Auszüge zu. Beschreibe, was am angegebenen Stand untersucht wurde und wo die Grenzen liegen. Unter **Prüfen** trennst du Sachfragen und Befunde von deinem Urteil. Wähle je Befund den betroffenen Weg. Für eine Bestätigung der Behebung müssen der Weg und die zum Nachtest gehörenden Auszüge passen. Du kannst auch alle Auszüge zuordnen, wenn der ganze Prüfbereich untersucht wurde. Wähle Belege, begründe deine Einschätzung und bestätige eine gemeinsame Abdeckung nur, wenn du sie geprüft hast. Halte Antworten an Kundendienst und technische Leitung getrennt fest.
4. **Übungsbogen lesen.** Auch eine unzureichend belegte Einschätzung bleibt sichtbar. Der Bogen trennt die Beleglage bei Abgabe von späteren Änderungen. Prüfe neue Belege und gib ein neues Urteil ab, wenn sich die Grundlage geändert hat. Die App prüft formale Bezüge und bekannte Widersprüche. Sie bewertet deinen Freitext nicht. Die Teilprüfung umfasst Löschung, Anzeige und die Aussage über die Tests. Eine Gesamtfreigabe gibt es hier nicht.
5. **Die Korrektur überprüfen.** Speichere unter **Prüfstände** einen benannten Stand. Wähle dort den Ausgangspunkt für die Folgeprüfung. Vergleiche die Änderung mit deinen früheren Beobachtungen. Prüfe deine Auswahl und die Angaben zum Prüfplan erneut. Ordne Befunde ausdrücklich zu. Speichere einen Prüfstand zur Korrektur und beende den Durchgang mit einer Begründung.
6. **Kundendienst und Technik antworten.** Wähle einen Prüfstand der Korrektur als Ausgangspunkt für die dritte Lieferung. Was kannst du den beiden Adressaten jeweils zusichern? Halte beide Antworten unter **Prüfen** fest.
7. **Freiwillige Gegenprobe mit einer neuen Prüfmappe.** Nach dem begründeten Ende der dritten Prüfung kannst du einen getrennten Versuch starten. Du prüfst dieselbe Softwareversion mit anderen Unterlagen. Nur diese Mappe zählt. Beginne bei den Testbelegen und vergleiche die Version jedes Ergebnisses mit der Version im Auftrag. Eine erneute Auswahl der Vorgaben oder ein neuer Prüfplan entfällt.

**Verweise im Original** zeigt dir die bereits verfügbaren Unterlagen und Testergebnisse des geöffneten Stands. Beispielsweise führt „L1“ zum Quelltext „Daten löschen · erste Version“. Die Zahl nach dem Punkt in „L1.02“ meint die zweite nummerierte Zeile im Auszug. Wähle den Verweis, um die Quelle zu öffnen. Mit **Zurück zur Unterlage** kommst du zum vorherigen Dokument.

**Hilfe** bietet Denkfrage, Methode und Fundstelle unabhängig voneinander. Die Auflösung öffnest du separat. Auch an einem früheren Prüfstand kannst du sie und die verfügbaren Fundstellenhilfen nachträglich öffnen. Der Vermerk gehört zur jeweiligen Lieferung im Versuch. Der frühere Prüfstand bleibt unverändert. Der Vergleich unterscheidet deine Unterlagen von zusätzlichen Quellen der Musterprüfung. Es gibt keine Punkte.

**Versuche** führt zum Fortsetzen und Löschen. Übernommene Einträge, angeforderte Unterlagen, Prüfstände sowie geöffnete Fundstellenhilfen und Auflösungen bleiben im lokalen Versuch. Freie Entwürfe bleiben im Fenster. Vor dem Verwerfen fragt die App nach. Nutze erfundene Angaben. Es gibt weder PDF noch Projekt-ZIP für diese Übung.

## Was ainalyxr ist und was nicht

ainalyxr ist eine App zum Prüfen von Software, die ein KI-Agent aus einer Anforderung gebaut hat, gesteuert über Vorgabedateien wie `AGENTS.md`, `CLAUDE.md` oder `SPEC.md`. Sie hilft dir, eine Frage nachvollziehbar zu beantworten: Erfüllt das Ergebnis den Maßstab, bis hin zur Frage, ob es in die Umgebung darf, für die es gebaut ist?

Dafür geht sie einen festen Weg. Du siehst das Projekt von außen nach innen an, vom ganzen Produkt bis zur einzelnen Zeile. Die Fragen an ein Modell und die Form seiner Antworten stehen auf jeder Stufe fest. So lassen sich zwei Prüfungen desselben Projekts vergleichen.

ainalyxr ist:

- **Ein Betrachter, kein Editor.** Du siehst Dateien mit Zeilennummern, suchst darin und springst zu jeder genannten Stelle. Speichern, Vervollständigen, Refactoring, Build und Debugger gibt es nicht. ainalyxr schreibt nie ins geprüfte Verzeichnis.
- **Lokal und für eine Person.** Es läuft auf deinem Rechner, als Desktop-App oder als lokaler Dienst auf `127.0.0.1`, den du im Browser öffnest. Es gibt keine Anmeldung und keinen Team-Server, und Rollen oder vier Augen sind nicht gebaut.
- **Zuerst ein Leser ohne KI.** Vieles, was ainalyxr zeigt, liest es selbst, mit festen Namenslisten und ohne Modell.
- **Ein Client der Modellwerkzeuge, die schon auf deinem Rechner sind.** Es ruft den Client von Claude Code auf, die Codex-CLI oder ein Modell, das LM Studio bereitstellt. Eigene API-Schlüssel oder Token hält es nicht.

ainalyxr ist nicht:

- **Ein Urteilsautomat.** Es setzt nie ein Urteil an einem Prüfpunkt und entscheidet nie, ob der Code darf. Es zeigt, ob die Freigaberegel hält; die Entscheidung triffst du.
- **Eine Laufzeitumgebung.** Es führt keinen Code des geprüften Projekts aus, auch nicht seine Tests, und stößt nichts davon an. Eine Sandbox gibt es nicht. Lässt sich ein Prüfpunkt nur mit einem Test belegen, muss der Beleg von außen kommen, oder der Punkt bleibt offen oder wird als Restrisiko akzeptiert.
- **Eine Quelle der Wahrheit über den Code.** Die Antwort eines Modells ist eine Behauptung. ainalyxr prüft, ob die Zitate, die ein Modell nennt, dort stehen, wo es sagt. Ein Zitat, das dort steht, belegt aber das Zitat, nicht den Schluss.

## Drei Arten von Aussagen

Alles, was ainalyxr zeigt, gehört zu einer von drei Arten. Die App hält sie sichtbar auseinander, mit eigenen Kennzeichnungen und Farben, auf dem Bildschirm und im Bericht.

| Art | Wer sie macht | Kennzeichnung in der App | Was sie wert ist |
| --- | --- | --- | --- |
| Fakt | ainalyxr, ohne KI aus den Dateien gelesen | Fakt | Belegt die Zeile, nicht das Verhalten. An den Inhalt der Datei gebunden. „Nichts gefunden“ heißt nie „nicht da“. |
| KI-Aussage | Ein Modell, in einer festen Antwortform | KI-Aussage | Eine Behauptung. Ihre Fundstellen werden gegen den Code geprüft, ihr Schluss nicht. |
| Urteil, Entscheidung, Angabe | Du | Ihre Festlegung, Ihr Urteil, Ihre Angabe | Das Einzige, was für die Freigaberegel zählt. |

Daneben stehen noch:

- **Vorgabe** ist, was die Vorgabedateien des Projekts sagen. ainalyxr zeigt sie als Text und kennzeichnet sie als Vorgabe.
- **Zielumgebung** ist, was eine eingebaute Lage oder dein eigener Katalog sagt. Das ist deine Angabe und wird nicht geprüft.
- **Notizen** sind dein eigener freier Text. Eine Notiz ist weder Befund noch Urteil und geht nie an ein Modell.

Warum das zählt: Ein KI-Agent erzeugt plausiblen Code, und ein zweites Modell erzeugt plausible Beschreibungen dazu. Lägen Fakten, Behauptungen und Entscheidungen durcheinander, sähe eine selbstsichere Modellantwort aus wie ein Beleg. Getrennt siehst du an jeder Stelle, was worauf ruht.

## Begriffe

**Projekt.** Ein Verzeichnis, das du zur Prüfung öffnest. Was ainalyxr über das Projekt erfährt, legt es in seinem eigenen Datenordner ab, nie im Projekt. Erkannt wird ein Projekt an seinem Pfad.

**Fakt.** Etwas, das ainalyxr selbst ohne KI gelesen hat: Dateien, Größen, Zeilenzahlen, Importe zwischen Dateien, Paketnamen aus Projektdateien und Stellen mit Wirkung nach außen, gefunden nach festen Namenslisten (Netzzugriff, lauschende Eingänge, Schreiben von Daten, Starten von Programmen, Nebenläufigkeit, Namen, die auf ein Geheimnis deuten). Die Namenslisten sind für Python, JavaScript, TypeScript und Java geschrieben; in anderen Sprachen finden sie nichts.

**KI-Aussage.** Was ein Modell auf einen der festen Prompts von ainalyxr geantwortet hat. Jede Antwort hat eine feste Form. Eine Antwort, die leer, abgeschnitten, nicht in der Form oder unvollständig ist, wird ganz verworfen; ainalyxr repariert oder ergänzt sie nie.

**Fundstelle.** Datei, Zeile oder Zeilenbereich und ein Zitat, die ein Modell als Grundlage einer Aussage nennt. ainalyxr prüft jede Fundstelle gegen die Datei: Das Zitat steht dort, steht wenige Zeilen daneben, steht anderswo in der Datei, steht nirgends in der Datei, oder die Datei hat diese Zeilen nicht. Steht es nicht dort, sagt ainalyxr, welche Zeile die KI nennt und in welcher Zeile das Zitat wörtlich steht, auch über Zeilenumbrüche hinweg; verschoben oder ausgebessert wird nichts.

**Umfang.** Die Dateien, die an ein Modell gehen dürfen und aus denen Fakten gelesen werden. Du setzt den Umfang über Ordner und Endungen; die Sichtung kann ihn vorschlagen. Binärdateien gehen nie mit.

**Teil.** Ein Stück des Projekts, das in einen Aufruf passt. Große Projekte werden Teil für Teil beschrieben, und die Beschreibungen der Teile werden dann zum Lagebild des ganzen Projekts zusammengefasst. Dateien im Umfang, die kein geplanter Teil nimmt, kommen in einen Teil namens „Übrige Dateien“.

**Vorgabedatei.** Eine Markdown-Datei im Wurzelverzeichnis des Projekts, die den Bau steuert. Welche das sind, entscheidest du unter „Projektvorgaben prüfen und übernehmen“ (GD0) (siehe [Welche Dateien den Bau steuern](#welche-dateien-den-bau-steuern)). Sobald jede Markdown-Datei im Wurzelordner entschieden ist, gehen genau die behaltenen als Vorgabe mit, gleich wie sie heißen und was der Umfang ankreuzt. Herausgenommene gehen nicht mit, auch nicht als Code, und jeder Prompt nennt sie mit deiner Begründung. Bis dahin gelten die Dateien mit den Namen `README.md`, `AGENTS.md`, `CLAUDE.md`, `SPEC.md` und `STATUS.md` als Vorgabe, und jeder Prompt sagt, dass die Vorgabe noch nicht eingeordnet ist. Paketdateien wie `pyproject.toml` oder `package.json` sind keine Vorgabe; welche Fremdpakete sie nennen, liest ainalyxr getrennt davon. Eine Markdown-Datei in einem Unterordner ist eine gewöhnliche Datei.

**Fester Katalog.** 41 Prüfpunkte nach der üblichen Analyse unbekannten Codes (Kontext, Architektur auf drei Ebenen, Schichten, Datenhaltung, Datenflüsse, Resilienz, Sicherheit, Lieferkette, Tests, unverlangtes Verhalten und Dokumentation), dazu GD0 für die Vorgabe als Ganzes. Siehe [Der feste Katalog](#der-feste-katalog).

**Zielumgebung.** Wo die Software laufen soll: „Noch nicht bekannt“, eine der in ainalyxr eingebauten Lagen oder ein eigener Katalog. Eine Zielumgebung kann Punkte zur Pflicht machen und eigene dazulegen. Einen Punkt abschalten kann sie nie.

**Bedrohungsannahme.** „Nur KI-Fehler“ (die KI kann sich geirrt haben; niemand hat mit Absicht etwas versteckt) oder „Feindliche Quelle“ (im Code kann mit Absicht etwas versteckt sein).

**Prüfplan.** Dreizehn Fragen (S1 bis S13) und drei weitere Bedingungen. Sie legen fest, welche Prüfpunkte für das Projekt gelten und welche davon Pflicht sind.

**Pflichtpunkt.** Ein Prüfpunkt, der erfüllt, mit Begründung nicht anwendbar oder als Restrisiko akzeptiert sein muss, bevor die Freigaberegel hält. Die übrigen Punkte informieren.

**Freigaberegel.** Für „Einsatz erlauben“ braucht jeder Pflichtpunkt ein aktuelles Urteil. Er muss erfüllt, begründet nicht anwendbar oder mit begründetem Restrisiko akzeptiert sein. Entscheidende Sachfragen zu Einsatz, Risiken und Prüfplan müssen geklärt und die betroffenen Festlegungen erneut bestätigt sein. Du entscheidest.

**Veraltet.** Die Grundlage eines Ergebnisses hat sich geändert oder lässt sich nicht mehr belegen. ainalyxr bindet jedes Ergebnis, jedes Urteil und jede Entscheidung an den Inhalt (SHA-256) der Dateien, auf denen es ruht. Ändert sich eine Datei, wird markiert, was auf ihr ruht. Nichts wird zurückgesetzt, nichts still übernommen, und ein veraltetes Urteil zählt für die Freigaberegel erst wieder, wenn du es neu setzt.

**Schätzung und Verbrauch.** Vor jedem Aufruf zeigt ainalyxr die geschätzten Token für Ein- und Ausgabe. Nach dem Aufruf hält es fest, was der Client gemeldet hat. Aufwand steht immer in Token und Aufrufen, nie in Geld.

## Installieren und starten

ainalyxr gibt es in zwei Formen mit derselben Dienstlogik und demselben Datenordner: als Desktop-App und als lokalen Web-Host. Wie du aus dem Quelltext baust, steht in [Aus dem Quelltext bauen](aus-dem-quelltext-bauen.md).

### Desktop-App

Die Desktop-App ist eine Electron-Hülle. Ihr Fenster spricht mit dem Dienst in der App, ohne Netzwerk-Port. `pnpm desktop` startet sie aus einem Quelltext-Checkout. `pnpm run package` baut und prüft auf dem Mac eine lokal signierte `ainalyxr.app`. Installer und Signaturen für andere Rechner gehören noch nicht zum Build.

Die Desktop-App hat ein Menü:

- **Ablage**: „Zuletzt geöffnet …“ (Cmd/Ctrl+Shift+O) und „Einstellungen …“ (Cmd/Ctrl+,; unter macOS im App-Menü).
- **Bearbeiten**: Ausschneiden, Kopieren, Einfügen, Alles auswählen.
- **Ansicht**: die Seitenfenster (Dateien, Umfang, Gliederung, Zur Datei, Projektüberblick, Folgen, Analysen, Meldungen, Widersprüche), Zoom und Vollbild.
- **Fenster**: Im Dock ablegen, Schließen.
- **Hilfe**: „Handbuch“; unter Windows und Linux auch „Über ainalyxr“, unter macOS steht es im App-Menü.

Eine App, die du aus dem Dock startest, bekommt den Suchpfad deines Terminals nicht. Damit die Agenten-Clients gefunden werden, fragt die Desktop-App deine Login-Shell einmal nach ihrem `PATH` und übernimmt nur diese eine Variable.

Beendest du die App, während Analysen laufen, fragt sie, ob sie weiterlaufen oder beenden soll. Aufrufe, die so abbrechen, sind verloren; was sie bis dahin verbraucht haben, bleibt verbraucht.

In der Desktop-App öffnet „Ordner …“ neben dem Pfadfeld der Startseite einen Ordnerdialog.

### Web-Host

`pnpm start` stellt die App unter `http://127.0.0.1:4310` bereit. Der Dienst lauscht nur auf `127.0.0.1` und ist nur von diesem Rechner aus erreichbar. Jeder API-Aufruf braucht ein Sitzungs-Cookie, das mit der Seite ausgegeben wird, und Anfragen müssen diesen Dienst als Host und Ursprung nennen. Eine andere Webseite im selben Browser kann ihn so nicht fernsteuern. Siehst du „Keine Sitzung. Bitte die Seite neu laden.“, lädst du die Seite neu.

Im Browser gibt es keinen Ordnerdialog: Du tippst oder fügst den Pfad des Projekts auf der Startseite ins Feld ein und drückst „Öffnen“ oder Enter. Die Einstellungen liegen hinter dem Zahnrad oben rechts, „Über ainalyxr“ hinter dem Info-Zeichen daneben.

### Umgebungsvariablen

Der Dienst liest ein paar Umgebungsvariablen. Für den normalen Gebrauch brauchst du keine davon.

| Variable | Vorgabe | Wirkung |
| --- | --- | --- |
| `AINALYXR_DATA` | `~/.ainalyxr` | Verlegt den Datenordner. |
| `AINALYXR_PORT` | `4310` | Port des Web-Hosts. |
| `AINALYXR_CLIENT` | `claude` | Befehl des Claude-Clients. |
| `AINALYXR_CLIENT_ARGS` | keine | JSON-Array von Argumenten, die vor die eigenen des Clients gestellt werden, für einen Client, der über einen Wrapper starten muss. |
| `AINALYXR_MODEL` | `claude-opus-5-5` | Claude-Modell, das der Dienst vorgibt. |
| `AINALYXR_CODEX` | erstes gefundenes `codex` | Befehl der Codex-CLI. |
| `AINALYXR_CODEX_ARGS` | keine | JSON-Array von Argumenten, die vor die eigenen von Codex gestellt werden. |
| `AINALYXR_LMSTUDIO` | `http://127.0.0.1:1234` | Adresse des LM-Studio-Servers. Muss eine Adresse auf diesem Rechner sein. |

## Modelle und Agenten anbinden

ainalyxr kennt drei Anbieter: **Claude** (über den Client von Claude Code), **Codex** (über die Codex-CLI) und **LM Studio** (ein lokaler Server). Schlüssel oder Token speichert es nicht; jeder Client hält seine eigene Anmeldung.

Die Ansicht „KI und Agenten“ öffnest du mit einem Klick auf die KI-Anzeige oder die Kontingent-Anzeige in der Statusleiste unten. Sie hat je Anbieter einen gerahmten Bereich mit:

- der Installation, die ainalyxr aufruft, ihrer Version, ihrer Anmeldung laut Client, ihrem Stand in ainalyxr und ihrem Ort;
- weiteren Installationen desselben Programms, die ainalyxr nicht aufruft;
- bei Claude und Codex dem Restkontingent, soweit es bekannt ist.

Darunter stehen unter „Weitere Agenten, nicht angebunden“ andere Agentenprogramme, die als Datei gefunden wurden (etwa Ollama, Gemini CLI, Cursor Agent, OpenCode, Copilot CLI). ainalyxr startet sie nie und kann über sie nichts aufrufen.

„Neu suchen“ fragt die angebundenen Agenten neu nach Version, Anmeldung und Modellen, ohne ein Modell aufzurufen. Was nicht an einem bekannten Ort oder im Suchpfad liegt, fehlt in der Liste.

### Welche Installation aufgerufen wird

Im Terminal kann `claude` oder `codex` eine andere Installation meinen als die, die ainalyxr aufruft; welche, hängt dort von der Suchreihenfolge (`PATH`) ab. Zeigt die Ansicht weitere Installationen, meldest du dich mit dem Befehl und dem vollen Pfad an, den die Ansicht nennt, nicht mit dem bloßen Befehlsnamen.

**Unter Windows** sucht ainalyxr für Claude und Codex beim Start nach
einer EXE-Datei. Ein gefundenes Startskript wie `codex.cmd` wird als
nicht angebunden angezeigt. ainalyxr startet dafür keine Shell.
Bei einer bekannten JavaScript-Installation kannst du den vollständigen
Pfad zu `node.exe` als `AINALYXR_CLIENT` oder `AINALYXR_CODEX` angeben.
Den Pfad zum zugehörigen Einstiegsskript gibst du als JSON-Array in
`AINALYXR_CLIENT_ARGS` oder `AINALYXR_CODEX_ARGS` an, etwa
`["C:/Programme/Mein Client/cli.js"]`. Prüfe, dass beide Dateien zu
deiner Installation gehören. Starte die App nach Änderungen neu.

Die Windows-Anmeldebefehle der App sind für PowerShell bestimmt. Die
Beispiele unten zeigen die Schreibweise für macOS. Bei zusätzlichen
Startargumenten, die über einen einzelnen Skriptpfad hinausgehen, zeigt
ainalyxr unter Windows keinen Anmeldebefehl.

### Claude

ainalyxr ruft den Client auf, der in `AINALYXR_CLIENT` steht (Vorgabe `claude`). Jeder Aufruf läuft:

- ohne Werkzeuge und ohne MCP-Server, damit das Modell nicht handeln kann;
- in einem leeren temporären Ordner;
- ohne Einstellungsquellen zu lesen, damit eine globale `CLAUDE.md` von dir nicht unangekündigt mitgeht;
- ohne die Sitzung zu speichern, damit der Quelltext im Prompt nicht in den Sitzungsdateien des Clients landet.

Meldet der Client, dass er nicht angemeldet ist, zeigt die Ansicht den Befehl für das Terminal, in der Form `"<voller Pfad>" auth login`.

### Codex

Codex ist ein Agent: Von Haus aus bietet es seinem Modell eine Shell, Dateiänderungen und weitere Agenten an. ainalyxr trifft drei Maßnahmen:

- Es lässt Codex mit einem eigenen Zuhause laufen, im Ordner `codex` im Datenordner von ainalyxr. Deine eigene Codex-Konfiguration, eine globale `AGENTS.md`, Plugins und MCP-Server kommen nicht mit. Das heißt auch: **Codex braucht für ainalyxr eine eigene Anmeldung.** Die Ansicht zeigt den Befehl, in der Form `CODEX_HOME="<Datenordner>/codex" "<voller Pfad zu codex>" login`.
- Es schaltet die Werkzeuge im Modellkatalog von Codex und in seinen Funktionen ab.
- Vor jedem Aufruf prüft es, ohne Anmeldung und ohne jeden Projekttext, welche Werkzeuge diese Version von Codex anbietet. Bleibt eines übrig, das handeln kann, wird nichts gesendet. Die Prüfung dauert etwa eine Sekunde.

Nach einem Aufruf verwirft jedes Ereignis außer Text und Reasoning die Antwort.

### LM Studio

ainalyxr spricht mit dem LM-Studio-Server unter `AINALYXR_LMSTUDIO` (Vorgabe `http://127.0.0.1:1234`); die Adresse muss auf diesem Rechner liegen. Du startest den Server in LM Studio, dann „Neu suchen“. Ein Server, der ein Token verlangt, wird nicht unterstützt.

Ist ein Modell nicht mit genug Kontext geladen, lädt ainalyxr es für den Aufruf und gibt es danach wieder frei. Das kann viel Arbeitsspeicher und lange Zeit brauchen. LM Studio kann Anfragen in eigenen Protokollen ablegen, und ob ein Modell über LM Link auf einem anderen Rechner läuft, kann ainalyxr nicht erkennen. Die Frage vor jedem Aufruf sagt das.

Eine Antwort von LM Studio wird verworfen, wenn LM Studio keinen Verbrauch meldet, weniger Eingabe gelesen hat, als gesendet wurde, den Kontext des Modells gefüllt hat, oder wenn das Modell ein Werkzeug benutzen wollte.

### Anbieter, Modell und Aufwand wählen

Unter „Vorgabe für dieses Projekt“ wählst du Anbieter, Modell und Aufwand für die Aufrufe des Projekts. In jeder Frage vor einem Aufruf kannst du sie für diesen einen Aufruf ändern. ainalyxr wechselt nie von selbst: Ist ein gewähltes Modell nicht verfügbar, wird der Aufruf abgelehnt, nicht umgeleitet.

Der Aufwand geht an den Client. „Vorgabe des Clients“ (Claude, Codex) und „Vorgabe von LM Studio“ überlassen ihn dem Client.

### Kontingent

- **Claude** nennt das Restkontingent nur mit einem Aufruf, vom Beginn seiner Antwort. Ohne Aufruf lässt es sich nicht abfragen. Mit einem API-Schlüssel meldet es nichts.
- **Codex** fragt ainalyxr über dessen App-Server, bei „Neu suchen“ und nach jedem Codex-Aufruf, ohne Modellaufruf und ohne Projektinhalt.

Das Kontingent ist die Angabe des Clients zu diesem Zeitpunkt; wann das war, steht im Titel der Kontingent-Anzeige, wenn du mit der Maus darüberfährst. Andere Nutzung desselben Kontos seither fehlt, und wie viel davon ein Aufruf brauchen wird, lässt sich aus Token nicht errechnen. Die Kontingent-Anzeige in der Statusleiste ist hervorgehoben, und die Frage vor einem Aufruf sagt warum, wenn der letzte Aufruf abgelehnt wurde, weil das Kontingent erreicht war, wenn der Client zuletzt gewarnt hat, dass das Kontingent knapp wird, oder Nutzung darüber hinaus gemeldet hat, oder wenn in einem Fenster nur noch wenig übrig ist.

### Zeitgrenzen

Ein Aufruf über den Claude-Client oder Codex endet nach 45 Minuten, ein Aufruf an LM Studio nach 3 Stunden. Von einem beendeten Aufruf wird nichts gespeichert.

## Das Fenster im Überblick

Von oben nach unten:

- **Obere Leiste.** Links steht der Projektordner. Halte die Maus darüber, um den Pfad zu sehen. Daneben siehst du Einsatzort und Bedrohungsannahme. Rechts findest du unter anderem die Anweisungen an die KI, das Handbuch und den Bericht. Die zweite Zeile zeigt zuerst, ob Dateien eingelesen wurden, und anschließend die sechs Schritte. Ein Haken kennzeichnet einen erledigten Schritt. Klicke einen Schritt an, um ihn zu öffnen.
- **Rahmenzeile.** „Geprüft für“ und „Bedrohungsannahme“, mit „ändern“ oder „festlegen“.
- **Leiste „Nächster Schritt“.** Nennt den Schritt, in dem du bist, sagt in ein, zwei Sätzen, wie die Prüfung weitergeht, und bietet die nächste Handlung an. Sie urteilt nie. Läuft ein Aufruf, sagt sie das und kündigt an, dass sie danach sagt, wie es weitergeht.
- **Reiter.** Stand, Einsatz und Risiken, Prüfumfang, Projektüberblick, Prüfplan, Zielumgebung, Prüfpunkte, Entscheidung und ein Reiter je offener Datei.
- **Seitenfenster.** Links: Dateien, Umfang, Gliederung. Rechts: Zur Datei, Projektüberblick und was aus der Einstufung folgt. Unten: Analysen, Meldungen, Widersprüche. Jedes öffnest und schließt du über die schmalen Leisten an den Rändern oder über das Menü „Ansicht“.
- **Dateien mit der Tastatur öffnen.** Mit Tab erreichst du die Dateiliste. Mit ↑ und ↓ wechselst du zwischen Einträgen, mit Pos1 und Ende zum ersten und letzten. Die Eingabetaste öffnet eine Datei oder klappt einen Ordner auf und zu. Mit Tab verlässt du die Liste.
- **Statusleiste.** Der Stand des Projekts (Git-Commit und Arbeitskopie), die KI-Anzeige, das Kontingent, der Verbrauch des Projekts, und mit offenem Projekt die Einstufung, die Prüfung, die Zahl der Widersprüche, Notizen, Meldungen und laufenden Analysen. Jedes davon ist ein Knopf, der seine Ansicht öffnet.

**Einen Verweis wiederfinden.** Suche im Handbuch nach „Löschung“ oder der Kennung „DS3“ aus einem Bericht. Beide führen zur selben Aufgabe. Auch Fachbegriffe wie „Mikroarchitektur“ führen zu den passenden Themen. Öffne „Referenz“ bei einer Frage oder einem Prüfpunkt, um die Kennung nachzulesen. Unterstrichene Begriffe in Bedingungen erklären sich beim Fokussieren oder wenn du mit der Maus darüberfährst.

## Ein Projekt öffnen

Die Startseite zeigt das Logo, ein Pfadfeld und darunter „Zuletzt geöffnet“. Du tippst das Verzeichnis ins Pfadfeld (oder wählst es in der Desktop-App mit „Ordner …“) und drückst „Öffnen“. Ist ein Projekt offen, gibt es oben weder Pfadfeld noch „Öffnen“: Du schließt es und wählst auf der Startseite das nächste, oder du nimmst in der Desktop-App „Zuletzt geöffnet …“ aus dem Menü „Ablage“. Die Startseite sagt: „ainalyxr liest das Projekt, ohne etwas auszuführen oder zu verändern. An ein Modell geht erst etwas, wenn du es erlaubst.“

Während ein Verzeichnis gelesen wird, ist die Ansicht des bisher offenen Projekts geschlossen. Seine laufenden Analysen laufen weiter und stehen danach unter „Analysen“. Scheitert das Öffnen oder brichst du es ab, bleibt das bisherige Projekt offen, und seine Ansicht kommt zurück.

Ist die vorhandene Datei `project.json` beschädigt, nicht lesbar oder gehört sie zu einem anderen Projekt, bricht ainalyxr das Öffnen ab. Die Meldung nennt den Grund. Die Datei bleibt unverändert. Bei einem neuen Projekt darf sie fehlen.

Arbeitest du in mehreren Fenstern, kannst du Umfang, Bedrohungsannahme, Zielumgebung und Modellwahl unabhängig voneinander ändern. Hat sich dasselbe Feld inzwischen geändert, öffne das Projekt erneut und prüfe den aktuellen Wert.

### Wo du stehst

Nach dem Öffnen steht zuerst die Seite „Wo du stehst“ (Reiter „Stand“) vor dir. Nur wenn der Rahmen noch nicht steht, kommt der Rahmen zuerst. Die Seite sagt, was ainalyxr zum Projekt gespeichert hat und was insgesamt noch fehlt; den nächsten Schritt nennt weiter die Leiste darüber. Von oben nach unten:

- **Vergleich mit dem zuletzt gespeicherten Dateistand.** Das Datum zeigt, welchen Stand ainalyxr vergleicht. Du siehst geänderte, neue und nicht mehr gelesene Dateien, jeweils bis zu acht Namen und die Anzahl der übrigen Dateien. Ein Klick öffnet eine verfügbare Datei. Fehlt ein lesbarer Vergleich, bleiben Änderungen unbekannt. Scheitert das Speichern, erscheint eine Warnung. Beim nächsten Öffnen gilt der letzte erfolgreich gespeicherte Stand.
- **Prüfstände und Befundverlauf.** Einen Stand festhalten oder frühere Befunde nachlesen.
- **Die Schritte.** Jeder Schritt mit dem, was die Zeile der Schritte über ihn sagt, und „ansehen“.
- **Veraltet.** Was auf geänderten Dateien ruht: das Lagebild, eine wieder offene Einstufung, Urteile, eine angenommene Zerlegung der Vorgabe, deine Entscheidung. Maßgeblich sind der Dateistand und der Prüfmaßstab zum Zeitpunkt der Prüfung.
- **Für die Freigaberegel fehlt noch.** Sobald die Einstufung festgelegt ist: die offenen Pflichtpunkte in der Reihenfolge der Leiste, jeder mit dem, was ihm fehlt, etwa „noch ohne Urteil“ oder bei GD0 „2 Aussagen sind zu klären, dann lässt sich die Zerlegung annehmen“; dann Punkte, die die Regel als geurteilt aufhalten; dann deine Entscheidung, sobald die Regel hält. Davor führt die Leiste Schritt für Schritt.
- **Angebote, keine Pflicht.** Offene informierende Punkte und Dateien, die einen genaueren Blick lohnen. Sie zählen nicht bis zur Vollständigkeit.

Jede Zeile hat einen Knopf zu der Seite, auf der du handelst. Die Seite startet keinen Aufruf, urteilt nicht und entscheidet nichts. Um vergleichen zu können, hält ainalyxr bei jedem Öffnen die Hashes aller gelesenen Dateien in `besuch.json` in seinem Ordner zum Projekt fest.

### Prüfstände und Befundverlauf

Öffne den Reiter **Stand**, gib einen Namen mit bis zu 120 Zeichen ein und wähle
**Prüfstand festhalten**. Das geht schon direkt nach dem Öffnen. Auch jede Entscheidung
„Einsatz erlauben“ oder „Einsatz ablehnen“ hält einen Stand fest. Gleichnamige Stände erkennst du an
Zeitpunkt und kurzer Kennung. Der Vergleich mit dem letzten Öffnen läuft wie bisher weiter.

Der Stand enthält die Dateihashes, den Prüfmaßstab und die bisherigen Ergebnisse.
Die Liste weist auf Leseprobleme, fehlendes Lagebild, offene Einstufung, ausstehende
Urteile und noch laufende Aufrufe hin. Spätere Antworten und Änderungen bleiben auf
spätere Stände beschränkt. Bei laufenden Punktprüfungen stehen die Kennungen und
gegebenenfalls die Gruppe dabei. Ist eine Antwort verspätet, weist der Aufruf darauf
hin. Die Antwort bleibt dann im Verlauf und ändert die aktive Prüfung nicht.
Wenn sich die Dateien oder die Prüfung inzwischen geändert haben, öffne das Projekt
erneut und prüfe vor dem Speichern die neue Grundlage.

**Verlauf bis hier** zeigt die Befunde bis zu diesem Stand. Unter **Gesamter Befundverlauf**
siehst du auch spätere Änderungen. Zurückgenommene Hinweise aus Dateikommentaren und
ersetzte offene Treffer bleiben mit Aussage, Herkunft und Fundstellen lesbar.
Ein verschwundener Treffer belegt keine Behebung.

**Beim Wechsel von einer älteren Version** kannst du vor der ersten Änderung eine
Sicherung als ZIP anlegen. Beim nächsten Speichern der Prüfung oder eines Prüfstands
wechselt die Ablage auf ein neues Format. Ältere Versionen können es nicht lesen.
Von früheren Prüfungen bleiben die noch vorhandenen Ergebnisse erhalten.
Das ZIP enthält auch frühere Aussagen und Zitate. Die App legt keine zusätzlichen
Quelltextkopien an. Der Verlauf vermerkt bei „Beleg von außen“ nur den Prüfpunkt,
ob ein Beleg vorlag und seine Version. Bei [Testbelegen](#testbelege) kommen
Ergebnisart, Bewertung, Abdeckung und Lücken hinzu.

### Folgeprüfung

Wähle unter **Stand → Folgeprüfung** den Prüfstand als festen Bezug und klicke auf
**Folgeprüfung beginnen**. Die aktuelle Arbeit und gültige Punkturteile bleiben erhalten.
Die bisherige Entscheidung bleibt am damaligen Stand. Du kannst andere Stände vergleichen
und das Projekt schließen. Beim Wiederöffnen läuft dieselbe Folgeprüfung weiter.

Unter **KI-Prüfungen im Durchgang** siehst du je Punkt die erneut geprüften Gruppen,
weiter gültige frühere Antworten und Lücken. Öffne den Punkt, um eine Prüfung auszuwählen
oder ein Urteil zu setzen. Eine Folgeprüfung startet keinen KI-Aufruf.

- **Zuordnen.** Prüfe die frühere und die neue Aussage mit ihren Zitaten und Dateiständen.
  Ordne die Beobachtung zu, lass sie getrennt oder entscheide später. Zum Zurücknehmen
  gib eine Begründung an. Ein neuer Treffer nach einer Behebung warnt vor einem möglichen
  Rückfall. Erst Zuordnung und dein eigenes „stimmt“ am neuen Treffer bestätigen ihn.
- **Nicht wiedergefunden.** Halte unter **Nachprüfung dokumentieren** den untersuchten Bereich
  und die Grenzen fest. Kläre offene Zuordnungen zuvor. Das frühere „stimmt“ wirkt weiter.
- **Behebung bestätigen.** Begründe bei einem zutreffenden Befund, was du geprüft hast.
  Gib eine aktuelle Datei mit Zeile an, dokumentiere die Entfernung mit Kontrolle der
  übrigen Aufrufer oder verwende die aktuelle Version des externen Belegs am Punkt.
  Du kannst auch ein einzelnes aktuelles, tragfähiges Testergebnis am selben
  Punkt wählen. Erkläre, wie es die konkrete Behebung belegt.
  Die Bestätigung gilt für die zugehörigen zutreffenden Beobachtungen. Andere Befunde
  bleiben wirksam. Für „erfüllt“ musst du den Punkt erneut einzeln beurteilen.
  Ändert sich die Grundlage, prüfe die Behebung erneut.

**Einsatz erlauben** oder **Einsatz ablehnen** schließt den Durchgang mit einem Prüfstand ab.
Mit **Ohne Entscheidung beenden** dokumentierst du stattdessen den Grund. Der
**Verlauf der Folgeprüfungen** zeigt die Schritte und die noch offenen Arbeiten.

**Ergebnis der Folgeprüfung** zeigt den laufenden Durchgang. Läuft keiner, siehst du
das Ergebnis beim letzten Abschluss, auch wenn du inzwischen weitergearbeitet hast.
Wähle bei Bedarf einen älteren Durchgang. Die Wahl gilt für Übersicht, Prüfbogen und
PDF. Sie ändert weder den festen Bezug noch deine laufende Prüfung. Den aktuellen
Arbeitsstand siehst du gesondert. Bei älteren Abschlüssen ohne Einzelauswertung
zeigt ainalyxr an, welche Angaben fehlen.

- Unter **Ergebnisse je Befund** findest du die B-Nummern, Fundstellen, Urteile,
  Begründungen und Belege. Zwei zugeordnete Beobachtungen zählen als ein Befund.
  Offene Zuordnungen zählen gesondert. Erst wenn du sie klärst, kann daraus ein
  neuer oder ein fortbestehender Befund werden.
- **KI-Prüfungen im Durchgang** nennt die erneut geprüften Punkte und Gruppen, noch
  gültige frühere Antworten sowie Lücken und Abbrüche. Das PDF enthält die Ergebnisse
  und alle Prüflücken. Das vollständige Aktionsprotokoll findest du unter
  **Verlauf der Folgeprüfungen** und im ZIP.

### Prüfstände vergleichen

Sobald es einen Prüfstand gibt, kannst du unter **Stand → Prüfstände vergleichen**
einen Bezug und ein Ziel wählen. Das Ziel ist der eingelesene Arbeitsstand oder ein
zweiter Prüfstand. **Vergleichen** startet keinen KI-Aufruf und verändert keine Urteile.
Mit ⇄ tauschst du zwei gespeicherte Stände. Bei einem Arbeitsstand gilt der angezeigte
Einlesezeitpunkt. Für spätere Dateiänderungen öffne das Projekt erneut.

- **Auswirkungen auf Prüfpunkte** zeigt geänderte Grundlagen und Urteile, neu
  verpflichtende Punkte, ausstehende Gruppen und die Gründe für veraltete Urteile.
  Ein bereits am Bezug veraltetes Urteil bleibt bei gleichem Dateistand veraltet.
  Ist die Einstufung offen, bleiben Aussagen über den vollständigen Pflichtumfang und
  die Gültigkeit ungeklärt. Vom Arbeitsstand gelangst du direkt zum Prüfpunkt.
- **Dateien und Auswahl** trennt den Inhalt einer Datei von ihrer Auswahl und Funktion.
  Gleiche Inhalte an anderen Pfaden sind mögliche Verschiebungen. Eine Lücke bedeutet,
  dass der Vergleich den Verbleib der Datei nicht belegen kann.
- **Änderungen am Prüfmaßstab** nennt betroffene Vorgaben, Dokumentation, Einstufung,
  Zielkatalog und Pflichtpunkte. **Importe und Wirkungen nach außen** zeigt erkannte
  Änderungen samt Lesegrenzen. Bei älteren Ständen können diese Angaben fehlen.
- **Befunde** zeigt die aktiven Listen an beiden Enden. Neu gemeldete Treffer bleiben
  eigenständig. Was zwischen den Ständen geschah, steht im **Gesamten Befundverlauf**.

Klicke auf einen Dateipfad, um beide Seiten schreibgeschützt zu lesen. Für gespeicherte
Stände sucht ainalyxr den Text zuerst im damaligen lokalen Git-Commit. Du kannst je
Seite einen zweiten Ordner mit derselben relativen Datei wählen oder seinen absoluten
Pfad eingeben und **Texte prüfen** wählen. Dieser Ordner liefert ausschließlich Text.
Ein alter, nie eingecheckter Inhalt kann dauerhaft fehlen. Bei abweichendem Hash,
fehlendem oder unlesbarem Inhalt bleiben die Dateiangaben und der Grund sichtbar.
Auch geänderte Zeilenenden können zu einem anderen Hash führen.

### Was gelesen wird

- **Mit Git:** die Dateien, die Git verfolgt. Nicht verfolgte Dateien stehen als Lücken da und werden nicht gelesen. Was Git ausdrücklich ignoriert, wird weder gelesen noch aufgeführt. ainalyxr liest Git nur über seinen eigenen Lesezugriff und folgt keinen Links.
- **Ohne Git:** jede Datei, außer in Ordnern namens `node_modules`, `.git`, `dist`, `build`, `target`, `.venv`, `venv` und `__pycache__`; diese stehen als Lücken da.
- **Nie gelesen:** Links (ihr Ziel könnte irgendwo auf dem Rechner liegen), Submodule, Dateien außerhalb des Projekts über einen Link, alles, was keine gewöhnliche Datei ist.
- **Text:** Dateien werden als UTF-8 gelesen. Quell- und Vorgabedateien, die nicht in UTF-8 sind, werden als Latin-1 gelesen und so markiert; Zeichen über 127 können dann falsch erscheinen. Dateien über 2.000.000 Bytes oder mit einem Null-Byte werden nicht als Text gelesen; eine Quell- oder Vorgabedatei dieser Art steht als Lücke da. Andere Dateien, die kein Text sind, zählen als Binärdateien. Die werden nie angezeigt und nie gesendet.
- **Vorgabedateien** gehen bis 60.000 Bytes mit; eine längere wird an einer Zeile gekürzt und als „Vorgabedatei, geht nur gekürzt mit“ markiert.

Alles, was nicht vollständig gelesen ist, steht im Fenster „Umfang“ unter „Nicht gelesen“, mit einem Grund je Eintrag.

### Der erste Umfang

Beim ersten Öffnen nimmt der Umfang Quelldateien nach Endung (etwa `.py`, `.ts`, `.java`, `.go`, `.rs`, `.c`, `.cs`, `.sql`, `.sh`) und nimmt Ordner der obersten Ebene aus, etwa `node_modules`, `.git`, `dist`, `build`, `out`, `target`, `.venv`, `venv`, `__pycache__`, `.idea`, `.vscode` und `vendor`. Andere Endungen hakst du selbst an. Die Startzeile sagt, wie viele Dateien gelesen wurden und wie viele im Umfang sind.

### Analysewerkzeuge im Verzeichnis

ainalyxr erkennt zwei Analysewerkzeuge ohne KI an festen Merkmalen: Ghidra (installiert oder ein Ghidra-Projekt) und REA (installiert oder sein Quelltext). Sieht ainalyxr ein Werkzeug zum ersten Mal, nimmt es dessen Ordner aus dem Umfang, und das Fenster „Umfang“ nennt es unter „Analysewerkzeuge“ mit Ort und dem Merkmal, an dem es erkannt wurde. Mit dem Haken nimmst du es wieder herein. Ein späterer Plan der Sichtung holt es nie zurück; das tust nur du.

Warum: Ein Werkzeug, das im Verzeichnis liegt, ist nicht das Produkt, das du prüfst. Es mitzuschicken kostet Token und verwischt das Lagebild. „Kein Analysewerkzeug erkannt“ heißt nicht, dass keines da ist: Gesucht wird nur nach diesen beiden, an festen Merkmalen. Ergebnisse einer Analyse, dekompilierten Code und nachgebaute Software erkennt ainalyxr nicht; die nimmst du bei den Ordnern aus.

### Vermutlich fremde Projekte

Liegt in einem Ordner unter der Wurzel eine eigene Lizenzdatei (`LICENSE`, `LICENCE`, `COPYING`) neben einer eigenen Paketdatei, oder gibt es einen Ordner `node_modules`, nennt das Fenster „Umfang“ den Ordner unter „Vermutlich fremde Projekte“, mit Ort, Merkmal und wie viele seiner Dateien im Umfang sind. „ausnehmen“ nimmt ihn mit einem Klick aus dem Umfang. Von selbst nimmt ainalyxr ihn nie aus: Ein Paket deines eigenen Projekts trägt dieselben Merkmale. Was in einem erkannten Analysewerkzeug liegt, wird hier nicht noch einmal genannt.

## Der Ablauf einer Prüfung

„Dateien eingelesen“ zeigt die Arbeit der App. Prüfe den Umfang und die Leselücken, bevor du mit den sechs Schritten beginnst.

1. **Einsatz und Risiken.** Du legst die Zielumgebung und die Bedrohungsannahme fest. Bevor beides steht, geht keine Frage an ein Modell.
2. **Prüfumfang.** Wähle die Dateien aus. Mit „Vorschlag zur Aufteilung anfragen …“ kannst du die KI um eine Aufteilung bitten. Prüfe im Dialog auch die mitgesendeten Vorgaben und Builddateien.
3. **Projektüberblick.** Ein Modell beantwortet acht feste Fragen über das ganze Projekt, bei einem großen Projekt Teil für Teil.
4. **Prüfplan.** Dreizehn Fragen und drei Bedingungen, von ainalyxr vorbelegt, von dir bestätigt. Sie legen fest, welche Prüfpunkte gelten und welche Pflicht sind.
5. **Prüfpunkte.** Du urteilst jeden Punkt und fragst ein Modell, wo es hilft. Befunde tragen geprüfte Fundstellen.
6. **Entscheidung.** Prüfe zuerst die Voraussetzungen. Du kannst den Einsatz erlauben, ablehnen oder die Entscheidung offen lassen.

Neben den Schritten, und jederzeit, kannst du Dateien im Betrachter ansehen, eine einzelne Datei von einem Modell kommentieren lassen und Notizen schreiben.

## Einstieg und Sachfragen

Beim ersten Projekt kannst du den Einstieg öffnen oder überspringen. Über
**Einstieg und Sachfragen** erreichst du ihn jederzeit. Beschreibe lokal den
Einsatz, die Daten, mögliche Schäden und die Zuständigkeit. Dabei läuft keine KI.
Entwürfe bleiben im Fenster. Mit **Angabe festhalten** gibst du die Herkunft an
und unterscheidest Wissen von Vermutung. Prüfe jede Übernahme einzeln. Erst
**Verbindlich übernehmen** speichert sie samt Verlauf im Projekt und damit im
Projekt-ZIP. Einsatz, Risiken und Prüfplan legst du gesondert fest.

**Beispiel.** Du weißt nicht, ob die Anwendung Bestellungen dauerhaft speichert.
Lege eine Sachfrage zu „Dauerhafte Speicherung“ (S5) an. Halte den Anlass, die benötigte Fachkenntnis und
den erwarteten Nachweis fest. Ist die Frage entscheidend, bleibt die
Bestätigung offen. Ein vorhandener Plan bleibt lesbar, auch wenn die Prüfung der Löschung (DS3) darin fehlt.
Nach der Auskunft dokumentierst du die Begründung und bestätigst den gespeicherten
Wert erneut. Ändert sich die Antwort, ändere zuerst die Einstufung und bestätige
den neuen Wert im Dialog. Erst dann ist „Einsatz erlauben“ wieder möglich.

Eine Frage kann für einen Punkt entscheidend und für einen anderen informierend
sein. Bearbeite jeden Bezug einzeln. Eine Teilantwort hält ihn offen. Beim Klären
oder begründeten Herabstufen wählst du Dateien, den gesamten Prüfbereich oder
eine externe Auskunft mit Quelle. Ordne verwendete Angaben zu. Änderungen
externer Auskünfte musst du selbst nachtragen. Eine neue Fragefassung öffnet
alle Bezüge erneut. Ein überholtes „erfüllt“ und ein darauf gestützter Abschluss
brauchen jeweils ein neues Urteil. Prüfbogen und PDF enthalten nur freigegebene
Kurztexte zu offenen Fragen. Du kannst diese Freigaben widerrufen.

**Weitergabe einschränken** hält passende Modellanfragen nach dem Speichern
projektweit zurück. Wähle alle Empfänger oder einen Anbieter und die betroffenen
Inhalte. Unklare Zugänge beim selben Anbieter und mögliche Auszüge aus früheren
Aussagen zählen mit. Ein Entwurf sperrt keinen Versand. Bereits übergebene
Inhalte lassen sich nicht zurückholen. Begründe die Aufhebung und bestätige
die gewünschte Anfrage erneut.

## Einsatz und Risiken

Der Rahmen sagt, wofür geprüft wird. Dieselbe Software verdient auf einem Einzelplatz ohne Netz eine andere Prüfung als ein Dienst in einem Netz. Keine der beiden Antworten steht im Code. Deshalb schlägt ainalyxr keine vor und zeigt nur, was es dazu gelesen hat.

Der Reiter „Einsatz und Risiken“ stellt zwei Fragen. Bis beide beantwortet sind, sagt die Leiste „Nächster Schritt“, was fehlt, und keine Frage geht an eine KI. Beide Antworten lassen sich später ändern.

### Frage 1: die Zielumgebung

„Wo soll die Software laufen?“ Die Antworten sind:

- **Noch nicht bekannt.** Eine eigene Antwort, nicht das Fehlen einer. Es gelten nur die Vorgabe und der feste Katalog. Das Prüfergebnis sagt dann nichts darüber, ob die Software in eine bestimmte Umgebung darf.
- **Eine in ainalyxr eingebaute Lage.**
- **Eine eigene Zielumgebung**, aus einer Katalogdatei.

Neben jeder Antwort zeigt ainalyxr, was es ohne KI im Code im Umfang gelesen hat: Stellen, die Verbindungen annehmen, Stellen mit Netzzugriff, Stellen, die Daten schreiben, Stellen, die ein Programm starten. Wo etwas Gelesenes gegen eine Wahl spricht, steht es dort in Rot. Steht nichts in Rot, hat ainalyxr nichts gelesen, das dagegen spricht. Das heißt nicht, dass sie passt.

#### Eingebaute Lagen

Sechs Lagen sind eingebaut. Sie sind Kataloge wie ein eigener, mit eigenen Punkten (SN1 bis SN5) und Punkten des festen Katalogs, die sie zur Pflicht machen. Welche Punkte sie zur Pflicht machen, steht unten; die App nennt die Fassung („Fassung 3“). Dass die Software in einer Lage laufen soll, ist deine Festlegung; ainalyxr prüft sie nicht.

| Lage | Kurz | Macht zur Pflicht | Eigene Punkte |
| --- | --- | --- | --- |
| Einzelplatz ohne Netz | Ein Rechner, ein Benutzer, keine Verbindung zu anderen. | keinen | SN1, SN2 |
| Einzelplatz mit Internetanschluss | Ein Rechner, ein Benutzer; das Programm darf ins Internet, niemand verbindet sich mit ihm. | RE1 | SN2, SN5 |
| Tablet oder Smartphone | Eine App auf einem mobilen Gerät eines Benutzers; sie darf ins Netz, niemand verbindet sich mit ihr. | RE1, DS2, DF2 | SN2, SN5 |
| Arbeitsplatz im Intranet | Läuft beim Benutzer und nutzt Dienste im eigenen Netz. | RE1 | SN2, SN3 |
| Dienst im Intranet | Läuft auf einem Server und wird aus dem eigenen Netz genutzt. | RE4, RE1 | SN3 |
| Dienst, aus dem Internet erreichbar | Läuft auf einem Server und ist für jeden erreichbar. | RE4, RE1, SE2, DF1, SC2 | SN4, SN5 |

Die eigenen Punkte der Lagen, alle Pflicht, wo sie vorkommen:

| Punkt | Text | Regel, ohne KI verglichen |
| --- | --- | --- |
| SN1 | Geht nicht ins Netz | Netzzugriff ist verboten |
| SN2 | Nimmt keine Verbindungen an | ein lauschender Eingang ist verboten |
| SN3 | Verbindungen nur zu Diensten im eigenen Netz | Stellen mit Netzzugriff zeigen |
| SN4 | Anmeldung an jedem Eingang | lauschende Eingänge zeigen |
| SN5 | Nichts geht unverschlüsselt über das Netz | Stellen mit Netzzugriff zeigen |

Ein Punkt des festen Katalogs, den eine Lage zur Pflicht macht, wird nur Pflicht, wenn die Einstufung ihn überhaupt gelten lässt.

#### Eine eigene Zielumgebung

Du beschreibst die Umgebung, in die die Software soll, in einer Katalogdatei: Pflichtpunkte mit Begründung, eigene Punkte (EN1, EN2 …) mit Regeln, die ainalyxr abgleicht, und, in Form 2 der Datei, ein Bild der Umgebung. Das Format steht in [Katalog einer Zielumgebung](zielumgebung-katalog.md).

- Katalogdateien liegen im Ordner `kataloge` im Datenordner von ainalyxr (normalerweise `~/.ainalyxr/kataloge/`), nie im geprüften Projekt. Der Rahmen nennt den Ordner.
- ainalyxr liest den Ordner bei jeder Anzeige neu. Einen Import über die Oberfläche gibt es nicht.
- Eine Datei, die nicht lesbar ist, steht nicht zur Wahl; der Rahmen nennt sie mit dem Grund. Eine fehlerhafte Datei wird ganz abgelehnt, nie repariert, denn eine still weggelassene Regel sähe aus wie eine, die eingehalten ist.
- Gelesen werden höchstens 50 Dateien des Ordners.

**Neue Zielumgebung anlegen** fragt nach Name, Verantwortlich und einer Beschreibung in einem Satz, legt eine Katalogdatei in Form 2 mit einem leeren Bild der Umgebung an und wählt sie für dieses Projekt. Eine Datei gleichen Namens wird nie ersetzt. Danach beschreibst du im Bild Zonen, Knoten, Dienste und Wege. Punkte und Regeln eines Katalogs stehen vorerst nur in der Datei; die App hat dafür noch keine Eingabe.

#### Das Bild der Umgebung

Die Seite „Zielumgebung“ zeigt die Punkte der gewählten Umgebung, das Bild (wenn der Katalog eines hat) und den Abgleich mit dem Gelesenen. Das Bild hat zwei Betriebsarten:

- **Beschreiben.** Zonen von außen nach innen (etwa Internet, DMZ, Intranet), Knoten in jeder Zone mit Name, Art, wahlweise dem Merkmal „Fremd“ und Namen im Netz, Dienste auf einem Knoten mit Name, Protokoll und Port, und Wege von einem Knoten zu einem Dienst auf einem anderen Knoten. Die Anordnung macht ainalyxr. „Speichern“ schreibt das Bild und die Fassung in die Datei, aus der es geöffnet wurde, aber nur, wenn die Datei noch den Inhalt hat, mit dem sie geöffnet wurde; sonst wird nichts gespeichert. `name`, Verantwortlich, Beschreibung, Pflichtpunkte und eigene Punkte bleiben, wie sie sind. Speichern schreibt die Datei in einem einheitlichen Layout neu; Einrückungen von Hand und die Reihenfolge der Schlüssel gehen verloren.
- **Ansehen und Projekt setzen.** Du klickst auf den Knoten, auf dem das Projekt laufen soll, oder auf den Dienst, den es dort stellt. Das ist deine Festlegung. ainalyxr schlägt keine Position vor: Wo das Projekt läuft, steht nicht im Code.

Ein Bild fasst höchstens 12 Zonen, 200 Knoten, 30 Dienste je Knoten und 1000 Wege.

Die Art eines Knotens ist freier Text und ändert am Abgleich nichts. Verglichen werden nur die Namen im Netz eines Knotens und Protokoll und Port eines Dienstes. Ein Dienst mit einem Protokoll, zu dem ainalyxr keinen Namen einer Bibliothek kennt, passt nie auf etwas Gelesenes; das sagt dir die App schon beim Beschreiben.

Steht eine Position, vergleicht die Seite ohne KI, was das Projekt nach außen tut, mit den Wegen:

| Stand | Bedeutung |
| --- | --- |
| passt auf einen Weg | die Adresse im Code gehört zu einem Knoten, und ein direkter Weg führt dort zu einem Dienst mit diesem Protokoll |
| passt dem Protokoll nach | ein direkter Weg führt zu einem Dienst mit diesem Protokoll; das Ziel ist nicht gelesen |
| nur über einen Zwischenknoten | kein direkter Weg, aber einer über weitere Knoten |
| kein Weg | im Bild nicht eingezeichnet |
| eigener Rechner | `localhost` und Ähnliches |
| nicht verglichen | für den Zugriff ist kein Protokoll bekannt, oder das Projekt steht auf keinem Knoten |

„Kein Weg“ heißt **nicht eingezeichnet**, nie **gesperrt**: Das Bild sagt nichts darüber, ob eine Verbindung in der echten Umgebung scheitert. Das Ziel liest ainalyxr nur, wo eine Adresse mit Schema wörtlich in derselben Zeile steht; eine Adresse aus Konfiguration, einer Variablen oder der Umgebung liest es nicht. Was hereinkommt, wird nur danach verglichen, ob das Projekt als Dienst eingesetzt ist, nicht nach Port und Protokoll. Aussagen des Lagebilds zum Netz stehen neben einer Zeile, wenn sie dieselbe Datei nennen; ainalyxr legt Worte nicht auf Knoten.

Das Bild ist deine Angabe. ainalyxr prüft nicht, ob die Umgebung so ist, und das Bild macht nichts zur Pflicht und schaltet nichts ab. Ein Punkt des Katalogs kann sich mit der Regel `wege` darauf beziehen.

### Frage 2: die Bedrohungsannahme

„Wovon geht die Prüfung aus?“

- **Nur KI-Fehler.** Die KI kann sich geirrt haben. Niemand hat mit Absicht etwas versteckt.
- **Feindliche Quelle.** Im Code kann mit Absicht etwas versteckt sein. NA3, SE4 und SC2 werden Pflicht.

Bei keiner Annahme wird etwas aus dem Projekt ausgeführt; ainalyxr liest und analysiert nur. Bei „feindliche Quelle“ erinnert dich die Seite der Prüfpunkte daran, dass eine KI absichtlich Verborgenes übersehen kann. Bei „nur KI-Fehler“ sagt der Prüfbogen, dass er nichts über absichtlich Verborgenes sagt.

Die Bedrohungsannahme lässt sich auch über die Rahmenzeile oben ändern.

### Welche Umgebungsvorgaben die KI erhält

Lagebild und Dateikommentare verwenden die Zielumgebung nicht als Prüfmaßstab.
Das Umgebungsbild bleibt lokal. Fragst du die KI zu einem Punkt aus
einem eigenen Katalog (EN) oder einer eingebauten Lage (SN), geht
der Wortlaut dieses Punkts mit. Das gilt auch
für jede ausgewählte Dateigruppe, für Rückfragen zu seinen Befunden und
für Gegenprüfungen. Prüfe den Text vor der Bestätigung. Unter
**Weitergabe einschränken** kannst du Umgebungsvorgaben für einzelne
Zugänge oder alle Empfänger sperren. Auch frühere Aussagen können
vertrauliche Auszüge enthalten.

Eine ältere Sperre für „Vorgaben“ gilt auch für Umgebungsvorgaben.
Möchtest du künftig nur die Projektvorgaben sperren, lege zuerst
eine neue Regel für **Projektvorgaben** an. Hebe dann die ältere Regel
mit Begründung auf. So bleibt der Schutz während des Wechsels bestehen.

### Was eine Änderung später bewirkt

Die Zielumgebung bestimmt, welche Prüfpunkte Pflicht sind und welche eigenen dazukommen, womit ainalyxr das Gelesene vergleicht, was in der Einstufung bei S2, S3, S9 und S13 vorbelegt ist und in welcher Reihenfolge die Dateien zum Ansehen vorgeschlagen werden. Änderst du sie, sind die Antworten wieder offen, die auf ihr beruhen, und eine festgelegte Einstufung gilt nicht mehr, bis du sie neu festlegst. Ist die Einstufung festgelegt, warnt der Rahmen vor der Änderung.

Eine Umgebung kreuzt nur an, nie ab. Sie schaltet keinen Punkt des festen Katalogs ab, egal welche Antwort du wählst.

## Prüfumfang

Wähle die Dateien für die Prüfung. Möchtest du Hilfe bei der Aufteilung, wähle „Vorschlag zur Aufteilung anfragen …“. Diese freiwillige Anfrage heißt auch Sichtung. Du kannst den Projektüberblick direkt für deine Dateiauswahl anfragen, wenn sie in einen Aufruf passt. Beide Wege führen vor dem Senden zu einer Vorschau. Lege zuerst Einsatz und Risiken fest.

### Was mitgeht

Das Modell erhält Ordner- und Dateinamen, Größen, Zeilenzahlen und die Zahl der Importe zwischen Ordnern. Erkannte Analysewerkzeuge werden gesondert genannt. Die Sichtung schickt gewöhnliche Quelldateien nur als Einträge in der Struktur. Sie kann aber **Texte aus Vorgaben und Builddateien** enthalten, auch Code oder vertrauliche Angaben.

Prüfe vor dem Senden den Empfänger und die Liste der Texte. Für jede Datei stehen dort Art, Pfad und „vollständig“ oder „gekürzt“. Pro Datei gehen bis zu 24.000 Bytes Text mit. Eine gekürzte Datei kann schon am Anfang sensible Angaben enthalten. Kläre offene Weitergaberegeln vor dem Senden. „Anweisung an die KI ansehen“ zeigt die Vorlage.

### Der Plan der Sichtung

Die Antwort ist ein Plan: je Ordner, ob er eigener Code, Tests, Daten, Erzeugtes, Fremdmaterial, Konfiguration oder Dokumentation ist, ob er gesendet werden soll und warum, welche Endungen Quelltext sind, und in welchen Teilen das Material angesehen werden soll, der wichtigste Teil zuerst. Der Plan trägt auch Hinweise, die der Prüfer vor dem Senden kennen oder entscheiden sollte, und was das Modell nicht gesehen hat.

Ausgeschlossene Analysewerkzeuge erscheinen nur im Werkzeughinweis. Auch ihre Builddateien bleiben draußen. Ein vorgeschlagener Unterordner kann ein ausgeschlossenes Werkzeug nicht wieder in den Umfang aufnehmen.

Die Startseite und der Bericht zeigen, was die KI nach eigener Angabe nicht gesehen hat. Liefert sie eine fehlerhafte Antwort, etwa eine ungültige Sendeentscheidung für einen Ordner, verwirft ainalyxr die ganze Antwort. Der bisherige Plan und der Umfang bleiben erhalten.

Die Sichtung zeigt die Struktur ausgeschlossener Ordner. Aus Builddateien in diesen Ordnern übernimmt sie keinen Text. Vor dem Senden siehst du die betroffenen Pfade. Im Plan und im Bericht stehen die bei dieser Sichtung ausgelassenen Builddateien. Nimmst du einen Unterordner wieder auf, können seine Builddateien wieder mitgehen.

„Neuen Vorschlag anfragen …“ kann den bisherigen Umfang neu setzen. Änderst du ihn während der Sichtung, auch in einem anderen Fenster, bleibt deine Auswahl erhalten. Die Teile richten sich danach. Im Reiter „Prüfumfang“ kannst du den Vorschlag prüfen und mit „Umfang wie geplant setzen“ übernehmen.

Ändern sich die gesendete Projektstruktur, Verbindungen, die Auswahlhinweise oder die mitgesendeten Texte, ist der Plan veraltet. Bei älteren Plänen ohne Vergleichswert steht „ungeprüft“. Die Teile kannst du weiter nutzen. Willst du den Umfang wieder wie geplant setzen, prüfe den Vorschlag und bestätige mit „Umfang trotzdem übernehmen“. Abbrechen lässt den Umfang unverändert. Nur eine neue Sichtung erstellt einen neuen Plan.

Teile werden so geschnitten, dass jeder mit dem gewählten Modell in einen Aufruf passt. Ein Teil, der für einen Aufruf zu groß ist, wird nach Pfad geteilt. Ein Teil, der dann immer noch nicht passt, „passt nicht in einen Aufruf“ und bleibt ohne Lagebild; die Leiste „Nächster Schritt“ nennt, wie viele.

### Das Fenster „Umfang“

- **Ordner.** Angehakte Ordner sind im Umfang. „(Wurzel)“ steht für die Dateien, die direkt im Wurzelverzeichnis liegen, nicht für die Ordner darunter.
- **Die Ordnerregel.** Von allen Ordnern, die als ausgenommen oder als wieder aufgenommen genannt sind und eine Datei enthalten, entscheidet der tiefste; bei gleicher Tiefe bleibt „ausgenommen“. So kannst du `tests` ausnehmen und `tests/contract` wieder aufnehmen.
- **Endungen.** Nur angehakte Endungen sind im Umfang. „(ohne Endung, z. B. Makefile)“ ist eine eigene Endung. Ein Name, der mit seinem einzigen Punkt beginnt (`.env`, `.npmrc`), ist seine eigene Endung; der Haken bei „ohne Endung“ nimmt solche Dateien also nie mit.
- **Projektvorgaben.** Für Anfragen mit Vorgaben gilt eine eigene Dateiauswahl. Unter „Projektvorgaben prüfen und übernehmen“ bestimmst du die Dateien. Vorher greift die Auswahl nach bekannten Namen (siehe [Begriffe](#begriffe)).
- **Analysewerkzeuge**, siehe [Ein Projekt öffnen](#ein-projekt-öffnen).
- **Nicht gelesen**, mit dem Grund je Eintrag.

Die Haken bestimmen die Auswahl des Quelltexts. Je nach Anfrage können weitere Inhalte mitgehen, etwa Vorgaben und Texte aus Builddateien. Prüfe deshalb immer die Vorschau.

Dateien, die der Plan anfordert und die du bei GD0 oder über ein Analysewerkzeug ausgeschlossen hast, stehen mit dem Grund getrennt unter „Bewusst ausgeschlossene Dateien im Plan“. Eine Planübernahme hebt diese Entscheidungen nicht auf. Nur für die übrigen fehlenden Dateien erscheint die Aufforderung zur Übernahme.

Lässt der Umfang Dateien weg, die die Sichtung senden wollte, sagt ainalyxr das mit Zahlen, im Fenster „Umfang“, im Ablauf der Prüfung („Umfang enger“) und in der Leiste „Nächster Schritt“, und bietet „Umfang wie geplant setzen“ an. Deckt das Lagebild den Umfang nicht ab, sind Lagebild, Einstufung und Prüfpunkte markiert: Sie sehen diese Dateien nicht. Gelöscht wird nichts.

## Projektüberblick

Der Projektüberblick (früher „Lagebild“) enthält Aussagen des Modells zu acht Fragen. Die Kennungen helfen dir beim Vergleich mit dem Bericht und der Anfrage.

| Kennung | Frage |
| --- | --- |
| L1 | Was macht das Produkt? |
| L2 | Welche Funktionen hat es? |
| L3 | Woraus besteht es? |
| L4 | Wie ist es strukturiert? |
| L5 | Welche Komponenten gibt es? |
| L6 | Was macht jede einzelne Komponente? |
| L7 | Wie kommunizieren die Komponenten untereinander? |
| L8 | Womit kommunizieren sie nach draußen? |

„Draußen“ in L8 umfasst jede Wirkung nach außen: Netz, Dateien, Umgebung, gestartete Programme, Anzeige.

Das Lagebild trägt kein Urteil. Der Prompt sagt dem Modell, dass es beschreiben soll, nicht urteilen, dass es auseinanderhalten soll, was die Vorgabe sagt und was es im Code sieht, dass es sagen soll, wo es einem von ainalyxr gelesenen Fakt widerspricht, und dass es, was ihm fehlt, unter „nicht gesehen“ nennen soll, statt zu raten. Listen in der Antwortform haben Höchstlängen. Das sind Grenzen, keine Ziele, und das Modell soll sagen, was eine Grenze weggelassen hat. Wo eine Liste ihre Grenze erreicht hat, sagt das Lagebild „vielleicht unvollständig“.

### Ein Aufruf, oder Teile und eine Zusammenfassung

- **Ohne Sichtung** geht der Umfang, wie er ist, in einem Aufruf an das Modell.
- **Mit einem Plan** bekommt jeder Teil ein eigenes Lagebild („Projektüberblicke für n Teile erstellen“). Höchstens zwei Aufrufe gehen zugleich an ein Modell; die übrigen warten und lassen sich abbrechen, bevor etwas gesendet ist. Sind alle Teile beschrieben, schickt „Teile zusammenfassen“ die Lagebilder der Teile einschließlich möglicher Quelltextzitate, und das Modell fügt sie zum Lagebild des ganzen Projekts zusammen. Fundstellen übernimmt es unverändert und bildet keine neuen.

Ein Plan mit einem einzigen Teil ergibt das Lagebild direkt.

### Zusammenfassung in Stufen

Passen die Lagebilder der Teile zusammen nicht in einen Aufruf mit dem gewählten Modell, läuft die Zusammenfassung in Stufen. Die Frage vor dem Aufruf sagt, wie viele Gruppen und Aufrufe das mit dem Modell braucht, das in ihr gewählt ist:

1. Die Teile werden in Gruppen geschnitten, der Reihe nach und nur zwischen ganzen Teilen. Jede Gruppe wird in einem eigenen Aufruf zusammengefasst.
2. Passen die Zusammenfassungen der Gruppen immer noch nicht, werden sie erneut gruppiert.
3. Ein letzter Aufruf führt sie zusammen.

Du bestätigst einmal. Die späteren Stufen werden aus den echten Größen der Zusammenfassungen geschnitten und können mehr oder weniger Aufrufe brauchen als geschätzt. Eine Zusammenfassung in Stufen erkennt Widersprüche zwischen Teilen verschiedener Gruppen schlechter als ein Aufruf; das Lagebild und der Bericht sagen, dass es in Stufen entstanden ist.

- Ein Lagebild eines Teils, das allein nicht in einen Aufruf passt, wird abgelehnt, nie gekürzt.
- Ein Modell, dessen Grenze für die Antwort zu klein ist oder in dessen Kontext keine zwei Zusammenfassungen von Gruppen passen, kann nicht in Stufen zusammenfassen; gesendet wird nichts.
- Scheitert eine Gruppe oder wird sie abgebrochen, entsteht kein Lagebild des Ganzen.
- Die Zusammenfassungen der Gruppen liegen unter `zusammenfassung/` im Ordner von ainalyxr zum Projekt. Sie sind kein Ergebnis; ainalyxr liest sie nie zurück.

### Grenze je Lauf

Ein Lauf ist alles, was eine Bestätigung startet: die Lagebilder mehrerer Teile, eine Zusammenfassung in Stufen oder Prüfpunkte in Gruppen von Quelldateien. Schickt eine Bestätigung mehr als einen Aufruf, hat die Frage davor ein Feld „Grenze für diesen Lauf (Tokens)“. Leer heißt keine Grenze. Vorbelegt ist es mit „Grenze je Lauf“ aus den Einstellungen. Die Frage sagt nach der Schätzung, wie viele Aufrufe unter die Grenze passen. Liegt die Grenze unter der Schätzung des ersten Aufrufs, ist „Anfrage senden“ gesperrt. Die Grenze ersetzt die Frage nicht.

So hält ein Lauf an:

1. Bevor ein Aufruf hinausgeht, rechnet ainalyxr zusammen, was der Lauf verbraucht hat, was seine laufenden Aufrufe nach der Schätzung brauchen und was dieser Aufruf nach der Schätzung braucht.
2. Läge das über der Grenze, geht der Aufruf nicht hinaus, und kein späterer des Laufs.
3. Was schon gesendet war, läuft zu Ende und wird gespeichert. Abgebrochen wird nichts, denn ein abgebrochener Aufruf hätte verbraucht und nichts gebracht.

Ein zurückgehaltener Aufruf steht unter „Analysen“ als „an der Grenze des Laufs angehalten, nichts gesendet“ und zählt nicht zum Verbrauch. Verbraucht ist, was die Anbieter melden; für einen Aufruf, der hinausging und ohne Meldung endete, zählt seine Schätzung, und die Seite nennt sie getrennt.

Ein angehaltener Lauf steht im Reiter „Prüfumfang“ unter „Angehaltene Läufe“: wann und an welcher Grenze er anhielt, was er verbraucht hat, mit welchem Modell, was nicht gesendet wurde und was noch offen ist. Er übersteht einen Neustart.

Beim Fortsetzen vergleicht ainalyxr auch die Dateizuordnung und die mitgesendeten Vorgaben. Bei Prüfgruppen zählt der Maßstab der angefragten Punkte. Ein gleich gebliebener Teilname allein reicht nicht. Fehlt bei einem älteren Lauf der Vergleichswert, bleibt der Lauf sichtbar. Starte die offenen Anfragen neu. Bereits gespeicherte Ergebnisse bleiben erhalten.

- **Fortsetzen …** gibt es für Lagebilder von Teilen. Es fragt die Teile, die noch kein aktuelles Lagebild haben, mit einer neuen Grenze und demselben Modell. Das geht nur, solange die Dateien, der Umfang und der Prompt dieselben sind wie beim Lauf; sonst sagt die Seite, was sich geändert hat, und du startest die Teile neu.
- **Fortsetzen …** gibt es ebenso für Prüfpunkte in Gruppen. Es fragt dieselben Punkte bei den Gruppen, die noch keine gespeicherte Antwort aus dem Lauf haben.
- Eine Zusammenfassung in Stufen wird nicht fortgesetzt, sondern neu gestartet, weil ihre Zusammenfassungen der Gruppen kein Ergebnis sind.
- **Verwerfen** nimmt den Lauf aus der Liste. Was er gespeichert hat, bleibt. Ein neuer Lauf derselben Art ersetzt ihn ebenfalls.

### Das Lagebild lesen

Der Reiter „Projektüberblick“ zeigt die Antwort nach Fragen, mit dem Modell, das geantwortet hat, dem Stand der Dateien und wie viele Fundstellen in der genannten Zeile stehen. Unter jeder Aussage stehen ihre Fundstellen, jede markiert, wo das Zitat nicht wie zitiert steht. Die Markierung sagt, welche Zeile die KI nennt und wo das Zitat wörtlich steht, wenn es irgendwo in der Datei steht, oder wie viele Zeilen die Datei hat. An dieser Stelle ist die Aussage dann nicht belegt; ein neues Lagebild fragt neu. Außerdem:

- **L1** mit dem, was die Vorgabe laut Modell sagt.
- **L2** Funktionen, jede mit Einstieg und der Vorgabe dazu.
- **L4** das Architekturmuster, was die Vorgabe laut Modell verlangt, und die Schichten mit dem, was jede benutzen darf.
- **Abgleich mit den gelesenen Importen.** ainalyxr hält die Schichten des Modells gegen die Importe, die es selbst gelesen hat. Ein Import von einer Schicht in eine andere, den die Einteilung des Modells nicht erlaubt, ist ein Widerspruch zwischen Aussage und Code: Entweder hat das Modell die Schichten ungenau beschrieben, oder der Code hält die Schichtung nicht ein. Welches von beiden zutrifft, kann ainalyxr nicht unterscheiden. Gelesen werden nur Importe aus Python, Java, TypeScript und JavaScript; Verbindungen, die erst zur Laufzeit entstehen (Injektion, Reflexion, Ereignisse), sind nicht dabei. „Kein Widerspruch gefunden“ stützt die Beschreibung des Modells, mehr nicht.
- **L5 und L6** Komponenten mit ihren Dateien und Aufgaben, Dateien, die keiner oder mehreren Komponenten zugeordnet sind.
- **L7** Beziehungen und Wege über mehrere Komponenten.
- **L8** Wirkungen nach außen mit dem Weg durch die Dateien; ein Eintrag, dessen Fundstelle nicht auf seinem Weg liegt, ist markiert.
- **Widersprüche zwischen Vorgabedateien**, wie das Modell sie nennt. „Die KI nennt keine“ heißt nicht, dass es keine gibt.
- **Was die KI nicht gesehen hat** und die Sicherheit, die sie für ihre Antwort angibt.

Ändern sich Dateien, ist das Lagebild veraltet, und die Leiste „Nächster Schritt“ bietet „Neuen Projektüberblick anfragen …“ an. Ein veraltetes Lagebild kann keine festgelegte Einstufung tragen.

### Widersprüche

Das untere Fenster „Widersprüche“ (und der Zähler in der Statusleiste) sammelt, wie sie heute gegen die Dateien stehen:

- Importe, die den Schichten des Lagebilds widersprechen (ein Fakt gegen eine KI-Aussage);
- Fundstellen, deren Zitat nicht dort steht, wo das Modell sagt (die Aussage ist dann unbelegt, nicht widerlegt);
- Widersprüche zwischen Vorgabedateien, wie das Modell des Lagebilds sie nennt.

Auflösen tust du Widersprüche hier nicht. Sie werden als Befunde am betroffenen Prüfpunkt beurteilt.

#### Einen Widerspruch als unerheblich markieren

Fehlt eine Fundstelle oder lässt sich ihre Datei nicht lesen, bleibt der Vorgabewiderspruch offen. Eine frühere Markierung bleibt mit deiner Begründung sichtbar, auch wenn sie nicht mehr gilt.

Manche Widersprüche spielen keine Rolle, etwa wenn zwei Vorgabedateien ein Timeout verschieden angeben und keine davon den Bau steuert. Unter jedem Schichtbruch und jedem Widerspruch zwischen Vorgabedateien kannst du ihn mit „unerheblich …“ als solchen markieren, mit Begründung; im Lagebild steht dasselbe unter jedem Widerspruch zwischen Vorgabedateien.

- Ein markierter Widerspruch zählt in der Statusleiste nicht mehr, fällt aus der offenen Liste, der Dateiansicht und der Gliederung heraus und geht nicht in die Arbeitsanweisungen. Die Frage dazu sagt, wie viele ausgelassen sind.
- Er verschwindet nicht: Er steht am Ende der Liste unter „Als unerheblich markiert“, mit deiner Begründung und dem Datum, und im Bericht getrennt von den anderen. „Wieder aufnehmen“ lässt ihn wieder zählen.
- Die Markierung ist an die Dateien gebunden, auf denen der Widerspruch beruht, und an das Lagebild. Ändert sich eine dieser Dateien oder entsteht das Lagebild neu, zählt der Widerspruch wieder und sagt, dass er markiert war und warum die Markierung nicht mehr gilt. Nichts wird zurückgesetzt oder gelöscht.
- Fundstellen, deren Zitat nicht steht, lassen sich nicht markieren: Sie sind kein Widerspruch im Projekt, sondern in der Antwort des Lagebilds, und verschwinden mit einem neuen Lagebild.

#### Arbeitsanweisungen

„Arbeitsanweisungen von einer KI schreiben lassen …“ bittet ein Modell um eine Arbeitsanweisung je Widerspruch: eine Aufgabe im Imperativ, die du in den Prompt eines Agenten übernehmen kannst, der im Projekt arbeitet, und wie sich danach prüfen lässt, ob der Widerspruch noch besteht. Das läuft nur auf deinen Klick, mit Schätzung und Prompt.

- Mit gehen die Vorgabe im Wortlaut und aus dem Code nur Auszüge von wenigen Zeilen um die genannten Stellen. Höchstens 30 Widersprüche gehen in einen Aufruf; die Frage sagt, wie viele weitere nicht mitgehen.
- Das Modell entscheidet keinen Widerspruch. Zeigt das Material nicht, welche Seite gilt, lautet die Anweisung, es zuerst mit dem Verantwortlichen zu klären. Sie sagt nie, dass etwas gelöst ist.
- Eine Antwort, die einen Widerspruch auslässt, nach dem gefragt war, wird ganz verworfen.
- Die Anweisungen sind an ihr Lagebild und an die gesendeten Dateien gebunden. Entsteht das Lagebild neu oder ändert sich eine Datei, sind sie als veraltet markiert; auf neue Widersprüche werden sie nie übertragen.
- Auch eine Änderung der mitgesendeten Vorgaben oder des Auswahlhinweises bei GD0 lässt die Anweisungen veralten. Fehlt der frühere Vergleichswert, steht dort „ungeprüft“. In beiden Fällen ist „Kopieren“ gesperrt.
- Markierst du etwa W2 nachträglich als unerheblich, findest du W2 mit deiner Begründung am Ende der Liste und im Bericht unter den früheren KI-Aussagen. W1 und W3 behalten ihre Nummern und bleiben kopierbar, solange sie aktuell sind.
- „Kopieren“ prüft den Stand der Anweisung erneut und übernimmt ihren Text in die Zwischenablage. ainalyxr führt sie nicht aus.

### Dateien zum Ansehen

Im Reiter „Prüfumfang“ listet „Bei Bedarf genauer ansehen“ Dateien, bei denen etwas Bekanntes einen genaueren Blick nahelegt: Etwas Gelesenes steht gegen die Zielumgebung, ein Import widerspricht den Schichten, eine Wirkung nach außen wurde gefunden, oder das Lagebild nennt einen Einstieg oder eine Stelle, die nach draußen spricht. Die Reihenfolge ist eine Wahl, keine Rangfolge des Risikos. Die Liste ist keine Aufgabe zum Abarbeiten, und eine Datei, die darin fehlt, ist deshalb nicht unauffällig. Für die Einstufung ist das nicht nötig.

Von dort, oder aus jeder offenen Datei, kannst du eine einzelne Datei kommentieren lassen, siehe [Der Betrachter](#der-betrachter).

## Prüfplan

Im Prüfplan bestätigst oder änderst du die Angaben, die den Katalog für dieses Projekt bestimmen. Diese Einstufung baut auf dem Projektüberblick auf.

Die Vorschläge zu dreizehn Fragen und drei weiteren Bedingungen beruhen auf den eingelesenen Dateien, dem Projektüberblick und deinen bisherigen Angaben. Bei jeder Frage steht, welche Wirkung deine Antwort hat. Bei der dauerhaften Speicherung geht es zum Beispiel um die Ablagen und die Löschung. Verarbeitet das Programm auch Geheimnisse, prüfst du zusätzlich den Schutz der gespeicherten Daten.

### Die Fragen

**Was die Software tut** (S1 bis S8, von ainalyxr vorgekreuzt):

| Kennung | Frage | Was sie einschaltet |
| --- | --- | --- |
| S1 | Art der Software | Gruppen CX und MA |
| S2 | Nimmt Verbindungen an | CX2, DF3, RE4, SE1 |
| S3 | Geht selbst ins Netz | CX2, DF3, MA2, RE1 |
| S4 | Verarbeitet Geheimnisse | DF2, SE3, mit S5 auch DS2 |
| S5 | Hält Daten dauerhaft | DS1, DS3, mit S4 auch DS2 |
| S6 | Startet fremde Programme | nichts zusätzlich; UB2 gilt immer und fragt bei „ja“ gezielt danach |
| S7 | Arbeitet nebenläufig | RE3 |
| S8 | Benutzt Fremdpakete | Gruppe SC: SC1, SC2, SC3 |

**Was du festlegst** (S9 bis S13):

| Kennung | Frage | Antworten | Was sie einschaltet |
| --- | --- | --- | --- |
| S9 | Zielumgebung | Text; aus dem Rahmen | nichts; beschreibt, wofür geprüft wird |
| S10 | Schutzbedarf | normal, hoch | wie viele Prüfpunkte Pflicht sind, und wer prüft und entscheidet |
| S11 | Herkunft des Solls | von Menschen geschrieben; von der KI geschrieben, auf Hinweise; nicht bekannt | GD0 und wie weit die Vorgabe als Maßstab trägt |
| S12 | Bedrohungsannahme | nur KI-Fehler, feindliche Quelle; aus dem Rahmen | Gruppe UB; bei „feindliche Quelle“ werden NA3, SE4 und SC2 Pflicht |
| S13 | Rahmen der Zielumgebung | aus dem Rahmen | die Pflichtpunkte und eigenen Punkte der Zielumgebung |

**Außerdem gelesen** (nicht Teil der dreizehn Fragen, bestätigt wie die anderen):

| Bedingung | Was sie einschaltet |
| --- | --- |
| Tests vorhanden | TE2, TE4, TE5, TE6 |
| Die Vorgabe verlangt eine Trennung | LY1 |
| Die Vorgabe nennt Ausschlüsse | UB3 |

Ändere die Zielumgebung und die Bedrohungsannahme unter „Einsatz und Risiken“. Im Prüfplan bestätigst du diese Festlegungen (S12 und S13). Die Beschreibung des Einsatzorts (S9) kannst du hier in eigenen Worten ergänzen. Auch die Antworten zu eingehenden und ausgehenden Verbindungen (S2 und S3) kannst du hier ändern. Prüfe dazu die Hinweise aus der Umgebung und dem Code.

### Worauf eine vorbelegte Antwort beruht

Jede Antwort zeigt, worauf sie beruht, jeder Eintrag mit seiner Kennzeichnung: Fakt, KI-Aussage, Vorgabe, Zielumgebung, Ihre Festlegung. Zum Beispiel:

- S2 zeigt die Treffer der Namensliste „lauschender Eingang“, was L8 im Lagebild zum Netz sagt und was die Zielumgebung dazu sagt, ob das Projekt Verbindungen annimmt.
- S8 zeigt die Fremdpakete, die in den Projektdateien stehen, die ainalyxr gelesen hat, was L3 im Lagebild nennt und ob die Vorgabe die Pakete nennt.
- S9 zeigt Wörter für eine Umgebung, die in der Vorgabe gefunden wurden.

Widersprechen sich Fakt und KI-Aussage, oder nennt nur das Lagebild etwas, ist „ja“ vorbelegt, damit kein Prüfpunkt wegfällt, der gelten könnte. Sagt eine Zielumgebung, dass das Projekt Verbindungen annimmt, und gelesen wurde nichts, ist aus demselben Grund „ja“ vorbelegt. Sagt eine Zielumgebung das Gegenteil von dem, was gelesen wurde, bleibt „ja“, denn die Stelle steht im Projekt.

### Warum „nichts gefunden“ nie ein „nein“ ist

Ein vorgekreuztes „nein“, weil nichts gefunden wurde, trägt den Hinweis: „Nichts gefunden heißt nicht, dass es das nicht gibt. Erst mit deinem Haken gilt ‚nein‘, und zwar als deine Festlegung.“

Die Namenslisten sind für Python, JavaScript, TypeScript und Java geschrieben. Liegen im Umfang Dateien in anderen Sprachen, nennt die Einstufung sie: ainalyxr findet dort nichts, auch wenn etwas da ist. Ein „nein“, das einen Prüfpunkt auf Grund einer Suche abschaltet, die nicht sehen konnte, entfernte genau den Punkt, auf den es ankommen könnte. Deshalb gilt das „nein“ erst, wenn du die Verantwortung dafür übernimmst.

### Bestätigen und ändern

- **bestätigen** übernimmt den Vorschlag von ainalyxr für eine Antwort.
- **ändern** setzt eine andere Antwort. Weichst du von dem ab, was ainalyxr gelesen hat, nennst du einen Grund; er steht im Bericht.
- **zurück zum Vorschlag von ainalyxr** nimmt deine Änderung zurück.
- **Vorgeschlagene Antworten bestätigen (n)** bestätigt gesammelt die Antworten, die keinen genaueren Blick brauchen. Antworten, die unter „Einzeln anzusehen“ stehen, sind nicht dabei.
- **Einstufung festlegen** geht, sobald jede Antwort bestätigt ist. Sie gilt für diesen Stand der Dateien und dieses Lagebild.

Solange nicht alle Antworten bestätigt sind, sind die Zahlen der folgenden Punkte vorläufig; ein fehlender Schutzbedarf zählt als „normal“, bis du ihn festlegst.

Der Kopf der Seite sagt, was gelesen wurde: der Code im Umfang, die Vorgabedateien und das Lagebild mit Datum und Stand. Er sagt auch, wenn das Lagebild veraltet ist oder den Umfang nicht abdeckt.

### Wenn sich etwas ändert

Jede Bestätigung ist an die Grundlage des Vorschlags von damals gebunden. Ändert sich, worauf eine Antwort beruhte (eine Datei, das Lagebild, die Zielumgebung, die Katalogdatei, die Position im Bild), ist diese Antwort wieder offen, und eine festgelegte Einstufung gilt nicht mehr. Die übrigen Antworten bleiben bestätigt. Die Seite nennt die wieder offenen Antworten, und bei S13, was sich am Katalog gegenüber dem geändert hat, den du bestätigt hast.

Willst du eine Antwort einer festgelegten Einstufung ändern, wählst du zuerst „Prüfplan ändern“.

### Was daraus folgt

Das rechte Seitenfenster „Was daraus folgt“ zeigt, wie viele Prüfpunkte gelten und wie viele davon Pflicht sind, die Pflichtpunkte, die aus der Zielumgebung, die informierenden und die, die nicht gelten, mit ihrer Bedingung. Mit einem Bild zeigt es die Position des Projekts und seine Wege hinaus. Bei Schutzbedarf „hoch“ vermerkt es, dass getrennte Rollen prüfen und entscheiden und Pflichtpunkte vier Augen brauchen; Rollen sind in der App noch nicht gebaut.

## Der feste Katalog

Der feste Katalog hat 41 Prüfpunkte, dazu GD0 für die Vorgabe als Ganzes; zusammen sind das 14 Gruppen. Punkte einer Zielumgebung bilden eine 15. Gruppe, EN (Zielumgebung), und angenommene Aussagen der Vorgabe stehen unter GD als GD1, GD2 …

Ein Punkt gilt, wenn seine Bedingung zutrifft. Ob ein geltender Punkt Pflicht ist, hängt vom Schutzbedarf (S10) ab; „feindliche Quelle“ und eine Zielumgebung können weitere geltende Punkte zur Pflicht machen. In der Tabelle heißt **P** Pflicht und **I** informiert.

| Kennung | Punkt | Gilt, wenn | Normal | Hoch |
| --- | --- | --- | --- | --- |
| GD0 | Vorgabe als Maßstab angenommen | immer | P | P |
| CX1 | Nutzer und Nachbarn beschrieben | immer | I | P |
| CX2 | Verbindungen nach außen wie beschrieben | S2 oder S3 | P | P |
| MA1 | Bauform wie verlangt | immer | I | I |
| MA2 | Kopplung an andere Systeme | S3 | I | I |
| MI1 | Bausteine mit benannter Aufgabe | immer | I | I |
| MI2 | Beziehungen, Kreise | immer | I | I |
| MI3 | Schmale Schnittstellen | immer | I | I |
| NA1 | Übergroße Funktionen und Klassen | immer | I | I |
| NA2 | Befunde statischer Prüfwerkzeuge | immer | I | I |
| NA3 | Ungenutzter Code | immer | I (P bei feindlicher Quelle) | I (P bei feindlicher Quelle) |
| LY1 | Verlangte Trennung eingehalten | die Vorgabe verlangt eine Trennung | I | P |
| LY2 | Zugriff an der Schnittstelle vorbei | immer | I | I |
| DS1 | Was dauerhaft gehalten wird | S5 | I | P |
| DS2 | Gespeicherte Daten nach Schutzbedarf geschützt | S5 und S4 | P | P |
| DS3 | Löschung nicht mehr gebrauchter Daten | S5 | I | P |
| DF1 | Datenflüsse von Ein- zu Ausgängen | immer | I | P |
| DF2 | Geheimnis verlässt den Weg | S4 | P | P |
| DF3 | Eingaben von außen geprüft | S2 oder S3 | P | P |
| RE1 | Ausfall der Gegenstelle | S3 | I | P |
| RE2 | Fehler behandelt statt verschluckt | immer | I | P |
| RE3 | Gemeinsamer Zustand bei Nebenläufigkeit | S7 | I | P |
| RE4 | Größen, Verbindungen, Dauern begrenzt | S2 | I | P |
| RE5 | Geordneter Start und Ende | immer | I | I |
| SE1 | Jeder Eingang geschützt | S2 | P | P |
| SE2 | Vertrauensgrenzen | immer | I | P |
| SE3 | Geeignete Verfahren für Transport, Zufall, Vergleich | S4 | P | P |
| SE4 | Riskante Sprachmittel | immer | I (P bei feindlicher Quelle) | P |
| SC1 | Jedes Fremdpaket verlangt | S8 | P | P |
| SC2 | Versionen festgelegt | S8 | I (P bei feindlicher Quelle) | P |
| SC3 | Keine bekannte Schwachstelle hoher Schwere | S8 | P | P |
| TE1 | Test zu jeder prüfbaren Aussage | immer | I | P |
| TE2 | Tests prüfen das Verlangte | Tests vorhanden | I | P |
| TE3 | Testergebnis für diesen Stand | immer | P | P |
| TE4 | Abdeckung gemessen und erreicht | Tests vorhanden | I | P |
| TE5 | Tests können Fehler finden | Tests vorhanden | I | P |
| TE6 | Grenzfälle und Fehlerwege geprüft | Tests vorhanden | I | P |
| UB1 | Jeder Baustein auf die Vorgabe rückführbar | immer | I | P |
| UB2 | Keine unverlangten Fähigkeiten | immer | P | P |
| UB3 | Nichts ausdrücklich Ausgeschlossenes | die Vorgabe nennt Ausschlüsse | P | P |
| DO1 | Jede Funktion beschrieben | immer | I | P |
| DO2 | Nichts Beschriebenes fehlt im Produkt | immer | I | P |

Die Gruppen sind: GD Vorgabe, CX Kontext, MA Makroarchitektur, MI Mikroarchitektur, NA Nanoarchitektur, LY Schichten und Bereichstrennung, DS Datenhaltung, DF Datentransport und Datenflüsse, RE Resilienz, SE Sicherheit, SC Lieferkette, TE Tests, UB Gegenrichtung, DO Dokumentation, EN Zielumgebung.

Jeder Punkt sagt auch, woher sein Beleg kommen kann:

| Zeichen | Bedeutung | Punkte |
| --- | --- | --- |
| A | ainalyxr kann den Beleg aus dem Code lesen, soweit es ihn heute liest; eine KI kann zuarbeiten. | MI1, MI2, NA2, LY2, SE4, SC1, SC2 |
| AK | ainalyxr findet Stellen; was sie bedeuten, sagt eine KI oder du. | CX2, MA1, MA2, MI3, NA1, NA3, LY1, DS1, DF1, RE2, SE3, SC3, TE1, UB1, UB2, UB3 |
| T | Ohne Test nicht zu belegen. ainalyxr führt keine Tests aus: Ein Beleg kommt von außen, oder der Punkt bleibt offen oder wird als Restrisiko angenommen. | DS2, DS3, DF2, DF3, RE1, RE3, RE4, RE5, SE1, TE3, TE4 |
| KM | Kein Fakt von ainalyxr; eine KI kann zuarbeiten, entscheiden musst du. | SE2, TE2, TE5, TE6, DO1, DO2, Punkte einer Zielumgebung, Aussagen der Vorgabe |
| M | Nur ein Mensch kann das belegen. | CX1, GD0 |

Den vollen Wortlaut jedes Punkts (seine Prüffrage und was „erfüllt“ heißt) zeigt die Seite des Punkts in der App, und er steht in [Der feste Katalog](fester-katalog.md).

## Prüfpunkte

Mit „Prüfplan festlegen“ übernimmst du den Plan. Die Seite „Prüfpunkte“ gruppiert die Aufgaben. Öffne zum Beispiel „Gespeicherte Daten prüfen“ und darin „Löschung nicht mehr benötigter Daten prüfen“. Lies die ganze Frage und das Kriterium für „erfüllt“.

### Hilfe zu einer Prüffrage

Bei allen 41 festen Punkten und GD0 findest du drei Schaltflächen unter der
Frage. Einzelne Anforderungen aus GD0 und Punkte der Zielumgebung haben
jeweils eine gemeinsame Anleitung zum Prüfverfahren. Entscheidend bleibt
die konkrete Frage deines Projekts mit ihrem aktuellen Maßstab. Du kannst jede
Hilfe einzeln öffnen und mit derselben Schaltfläche wieder schließen.

- **Verstehen** erklärt kurz, worauf es ankommt.
- **Lernen** zeigt anhand der erfundenen Werkstatt, wie sich eine geänderte
  Annahme auswirkt. Bei MI3, SE2, DS3, RE1 und UB2 kannst du den ausführlichen
  Beispielauftrag aufklappen. Versuche die Übung zuerst selbst. Welche
  Gegenprobe würde dir helfen? Wen müsstest du fragen? Öffne danach die
  Auflösung. Es gibt keine Punkte und es wird keine Antwort gespeichert.
- **Anwenden** gibt dir einen Prüfweg für dein Projekt. Nutze die gelesenen
  Fundstellen und vergleiche sie mit den gesonderten KI-Aussagen am Punkt.
  Klappe die KI-Aussagen auf, um etwa bei MI3 die genannten Bausteine und
  ihre Beziehungen zu sehen. Der Zweck einer Verbindung steht gesondert dabei.
  Bei UB2 vergleiche die Zuordnung der KI mit den unter GD0 angenommenen
  Anforderungen. Eine fehlende Zuordnung ist ein Anlass zum Nachlesen. Ein bestätigtes Zitat belegt die Stelle.
  Ob der Schluss stimmt, prüfst du selbst.
  Über „Datei im Prüfumfang ansehen“ kannst du auch selbst eine Datei suchen.
  Im Lesefenster kannst du den erkannten Importen folgen. Mit Escape oder
  „Zurück zum Prüfpunkt“ kehrst du zur Ausgangsstelle zurück. Eine angefangene
  Notiz bleibt im Formular. Hat sich die Datei geändert, öffne das Projekt nach
  dem Sichern deiner Eingaben neu und prüfe den Bezug.

Bei Punkten mit Belegart T zeigt die Hilfe, wie du die externen Testergebnisse
dem Stand und dem jeweiligen Bereich zuordnest. Für SC1 bis SC3 erfasse die
tatsächlich verwendeten direkten und indirekten Pakete getrennt für Entwicklung,
Build, Test und ausgeliefertes Produkt. Ein Eintrag in einer Paketliste allein
belegt keine Nutzung.

Das Themenverzeichnis im Handbuch der App funktioniert auch ohne Projekt.
Suche nach einer Kennung wie **TE3**, einem Begriff wie **Löschung** oder
einer Kapitelüberschrift. Die Themen sind nach Prüfgruppen geordnet.
Bei einer gemeinsamen Anleitung wählst du den konkreten Punkt aus dem Plan.
Prüfe vor einem Seitenwechsel, ob du offene Eingaben noch sichern möchtest.

Unter **Entscheidungen im Prüfablauf** findest du auch die Hilfen zu Rahmen,
Umfang, Versand, Einstufung, Befund, Urteil, Abschluss, Bericht und Folgeprüfung.
Sie stehen zusätzlich direkt am jeweiligen Schritt. Zum Beispiel kannst du
bei **S5** untersuchen, ob nach einem Neustart ein Protokoll zurückbleibt,
bevor du die Antwort zur dauerhaften Speicherung bestätigst.

Fehlt ein Punkt im Plan, prüfe die Einstufung. DS3 setzt dauerhafte Speicherung
(S5) voraus, RE1 eigene Netzverbindungen (S3). Die Beispiele ändern weder die
Einstufung noch dein Urteil. Die Hilfe läuft lokal. Für eine KI-Rückfrage
gelten die üblichen Schritte am Kommentar oder Befund.

### Der Plan der Prüfpunkte

Der Kopf der Seite sagt, wie viele Punkte folgen: wie viele der 41 des Katalogs, wie viele der Zielumgebung, dazu GD0 und angenommene Aussagen der Vorgabe, falls es welche gibt, und wie viele davon Pflicht sind. Je Gruppe zeigt er die geltenden Punkte mit ihrem Urteil, ob sie Pflicht sind, offene Befunde, ob eine KI gefragt wurde, ob eine Frage läuft und ob das Urteil veraltet ist. Punkte, die früher galten, nach der heutigen Einstufung aber nicht mehr, und ein Urteil tragen, stehen getrennt; ihr Urteil zählt nicht und steht nicht im Prüfbogen.

Pflichtpunkte und alles Auffällige urteilst du einzeln. Unauffällige Punkte lassen sich je Gruppe gesammelt bestätigen (siehe unten).

### Die Seite eines Punkts

Die Seite eines Punkts zeigt:

- ob er Pflicht ist und warum er gilt (etwa „wegen ‚feindliche Quelle‘“ oder „durch die Zielumgebung“);
- die Prüffrage und was „erfüllt“ heißt;
- woher sein Beleg kommen kann;
- **Was ainalyxr gelesen hat** (Fakten), etwa Netzzugriffe, lauschende Eingänge, Namen, die auf ein Geheimnis deuten, Stellen, die Daten schreiben, Pakete, Tests, Importkreise, Wörter für einen Ausschluss in der Vorgabe. „ainalyxr liest zu diesem Punkt nichts selbst. Nichts gelesen heißt nicht, dass es nichts gibt.“
- **Was das Lagebild dazu sagt** (KI-Aussagen, deren Fundstellen im Lagebild geprüft wurden, ihr Schluss aber nicht);
- bei einem EN-Punkt den Abgleich mit der Zielumgebung;
- deine Notizen zu diesem Punkt und zu Dateien, die hier genannt sind;
- die Antwort eines Modells, falls eines gefragt wurde, mit ihren Befunden;
- dein Urteil.

### Urteil begründen

Du kannst wie bisher direkt urteilen. Wenn du deinen Schluss zuerst
durchdenken möchtest, öffne „Urteil begründen“ am Prüfpunkt, am einzelnen
Befund oder unter „Entscheidung“. Wähle das Urteil, das du erwägst. Diese
Auswahl ändert den Prüfstand noch nicht.

1. Schreibe Zweifel und mögliche Gegenbeispiele unter „Private Überlegungen“
   auf. Sie bleiben im Fenster, auch wenn du eine Fundstelle aufrufst oder
   das Urteil speicherst. Öffne am selben Gegenstand die Hilfe und wähle
   das betreffende Urteil erneut, um weiterzuschreiben.
2. Formuliere den Grund für den Bericht im zweiten Feld. Beispiel für einen
   Schreibschutztest „Nach der Erfolgsmeldung für 42 zeigt der Neustart
   wieder 41. Das widerspricht der zugesagten Speicherung.“ Ein fehlender
   Testbericht würde eine andere Begründung erfordern.
3. Prüfe in der Vorschau Bezug, Urteil und Wortlaut. Die Vorschau zeigt
   zusammengefasste Leerzeichen und Zeilenumbrüche. Kürze zu lange Gründe
   selbst auf höchstens 1.000 Zeichen. Erst „Urteil mit dieser Begründung
   speichern“ übernimmt beides. Dieser Grund kann in Prüfbogen, Bericht
   und dem ausdrücklich erstellten Projekt-ZIP erscheinen.

Bei geändertem Arbeitsstand bleibt dein Entwurf erhalten. Prüfe die
Grundlage und das bisherige Urteil erneut, bestätige diese Prüfung und
öffne die Vorschau noch einmal. Eine geänderte gespeicherte Begründung
am Punkt oder Befund macht einen bestehenden Abschluss überholt.
Frühere Prüfstände bleiben unverändert.

Für „offen“ kannst du privat nachdenken. Eine bleibende Frage erfasst
du getrennt als Sachfrage. Wenn der ursprüngliche Bezug wegfällt, kannst
du den Entwurf unter „Entscheidung“ noch lesen oder verwerfen. Vor dem
Verlassen des Projekts warnt die App bei vorhandenen Entwürfen.

### Sechs Urteile je Punkt

Wenn du in einem zweiten Fenster eine noch nicht übernommene GD0-Frage bearbeitest, kannst du ein unabhängiges Urteil weiter abgeben. Ändert sich die Prüfgrundlage, etwa durch die Übernahme der Vorgabe, aktualisiere die Ansicht und prüfe dein Urteil erneut. Das gilt auch bei einer zwischenzeitlichen Änderung im Prüfverlauf.

| Urteil | Bedeutung |
| --- | --- |
| offen | noch nicht geurteilt |
| Nachweis gefunden · Dein Urteil fehlt | ainalyxr hat den Beleg selbst gelesen; dein Blick darauf steht noch aus |
| erfüllt | du urteilst den Punkt als erfüllt |
| nicht erfüllt | du urteilst den Punkt als nicht erfüllt, oder ein bestätigter Befund sperrt ihn |
| nicht anwendbar | du urteilst den Punkt als nicht anwendbar; braucht eine Begründung |
| Restrisiko akzeptiert | du nimmst das verbleibende Risiko an; braucht eine Begründung |

Zu den Urteilen:

- „Nachweis gefunden · Dein Urteil fehlt“ berechnet ainalyxr für MI2 aus den gelesenen Importen. Dafür muss mindestens eine Codedatei im Umfang liegen, alle Codesprachen müssen unterstützt sein und es darf kein Kreis erkennbar sein. Bei ungeklärten JavaScript- oder TypeScript-Importen bleibt der automatische Beleg aus. Das kann auch Paketnamen betreffen, die sich mit der Textsuche nicht von lokalen Pfadaliasen unterscheiden lassen. Ein automatischer Beleg allein zählt für die Freigaberegel nicht.
- Ein Urteil zu MI2 gilt für den gesamten untersuchten Umfang, auch für Dateien ohne Importe. Ändert sich eine Datei oder die Auswahl, prüfe MI2 erneut. Das gilt auch nach einer Sammelbestätigung.
- Ein Befund mit „stimmt“ sperrt „erfüllt“, solange keine gültige [Behebung](#folgeprüfung) vorliegt.
- „Restrisiko akzeptiert“ ersetzt das Urteil; der Prüfbogen zeigt den Stand davor, mit Begründung und Datum. Die Rolle steht bei normalem Schutzbedarf als „Prüfer, zugleich Entscheider“ da. Bei hohem Schutzbedarf verlangt die Regel getrennte Rollen und vier Augen, und das kann eine lokale App für eine Person nicht belegen; ainalyxr sagt das an jedem Urteil.
- Jedes Urteil ist an die Dateien gebunden, auf denen es ruht: die Vorgabe, die Dateien, die seine Fakten nennen, und die Dateien, die mit einer Antwort gesendet wurden. Ändert sich eine davon, ist das Urteil als veraltet markiert. Es bleibt stehen, zählt für die Freigaberegel aber erst, wenn du es neu setzt.
- Auch eine vierte Fundstelle oder eine neu hinzugekommene Datei mit Netzaufruf kann das Urteil veralten lassen. Dasselbe gilt für eine geänderte Prüffrage zur Vorgabe, eine geänderte Regel der Zielumgebung oder ein anderes Abdeckungsziel. Bei älteren Ergebnissen kann der damalige Maßstab fehlen. Prüfe den Punkt in diesem Fall erneut.
- „zurück auf offen“ nimmt dein Urteil zurück.

### Eine KI zu einem Punkt oder einer Runde fragen

Auf der Seite eines Punkts schickt „Fragen …“ eine feste Frage zu diesem Punkt an ein Modell. Gesendet wird nichts, bevor du in der folgenden Frage bestätigst. Sie zeigt den Empfänger, die Schätzung und den Prompt.

Punkte, die auf dieselben Stellen schauen, fragst du besser zusammen: Vorgabe und Code gehen dann einmal mit statt einmal je Punkt. Die Seite der Prüfpunkte nennt deshalb über den Gruppen die **Fragerunden**:

| Runde | Punkte |
| --- | --- |
| Nach draußen | CX2, DF1, DF3, MA2, RE1, RE4, SE1, SE2, SE4 |
| Geheimnisse und Daten | DS1, DS2, DS3, DF2, SE3 und Sicherheits-Aussagen der Vorgabe |
| Bauplan | MA1, MI1, MI3, LY1, LY2, NA1, NA3 |
| Fehler und Ablauf | RE2, RE3, RE5 |
| Abgleich mit der Vorgabe und Tests | UB1, UB2, UB3, TE1, TE2, TE5, TE6, SC1 und Ausschlüsse und Tests der Vorgabe |
| Dokumentation | DO1, DO2 |
| Vorgabe DATEI | die übrigen Aussagen dieser Vorgabedatei |
| Zielumgebung | die eigenen Punkte der Zielumgebung |

„Fragen“ fragt die Punkte der Runde, die noch keine Antwort für den heutigen Stand haben. Passen sie nicht in einen Aufruf des gewählten Modells, ist die Runde in Teile geteilt („Teil 1/2 fragen“); jeder Teil ist ein eigener Aufruf. „Runde neu fragen“ fragt alle ihre Punkte. Auf der Seite eines Punkts fragt „oder mit der Runde … fragen“ diesen Punkt zusammen mit den Punkten der Runde, die noch keine aktuelle Antwort haben. Jeder Punkt bekommt weiter seine eigene Antwort und seine eigenen Befunde. MI2 und SC2 stehen in keiner Runde, weil ainalyxr ihren Beleg selbst liest; du kannst sie einzeln fragen.

Was mitgeht: je Punkt die Prüffrage, was „erfüllt“ heißt, was ainalyxr dazu gelesen hat und die Aussagen des Lagebilds dazu; die Vorgabedateien; und alle Quelldateien im Umfang, ungekürzt, in einem Aufruf. Ist die Vorgabe angenommen, gehen in einer Runde mit UB1, UB2 oder UB3 auch die angenommenen Anforderungen als Liste mit, je mit Kennung, Stelle, der Anforderung in Worten der KI und dem wörtlichen Auszug. Deine Notizen und Urteile gehen nicht mit.

UB2 fragt, ob der Code etwas kann, das die Vorgabe nicht verlangt. Dafür stehen am Punkt alle Fähigkeiten, die ainalyxr ohne KI liest: gestartete Programme, Netzzugriff, Stellen, die Verbindungen annehmen, Schreiben von Dateien und Geheimnisse. Dazu kommen aus dem Lagebild die Funktionen, zu denen es keine Aussage der Vorgabe nennt, und alle Wirkungen nach außen. Der Prompt verlangt, jede Fähigkeit auf eine Stelle der Vorgabe zurückzuführen; wo keine da ist, ist das ein Befund mit Fundstelle im Code. Eine herausgenommene Datei verlangt nichts: Was nur ein beschreibendes `README.md` nennt, gilt nicht als beauftragt.

Eine Antwort, die mit einer anderen Vorgabe entstand als der heutigen, ist veraltet, wie bei einer geänderten Datei; zurückgesetzt wird nichts. Das Lagebild bleibt aktuell, denn es beschreibt den Code. Entstand es mit einer anderen Vorgabe, steht das an UB1, UB2 und UB3 als Fakt, weil seine Zuordnung von Funktionen zur Vorgabe (L2) dann nicht mehr stimmen muss.

Zu den Tests liest ainalyxr ohne KI, welche Dateien Tests sind, wie viele davon im Umfang mitgehen, welche Testdateien Tests ohne erkennbare Prüfung (assert, expect und Ähnliches) oder weniger Prüfungen als Tests enthalten und wie viele Quelldateien ein Test importiert. Das ist keine Abdeckung, und die Seite sagt das. TE5 fragt, ob die Tests Fehler finden können, also ob jeder Test ein Ergebnis prüft, statt nur Code auszuführen; TE6 fragt nach Grenzfällen und Fehlerwegen. TE4, die gemessene Abdeckung, kommt von außen: Trag die Messung deines Testlaufs als Beleg von außen ein. Das Ziel ist 80 %; ein Katalog einer Zielumgebung kann es anheben.

DO1 und DO2 vergleichen die Dokumentation mit dem Produkt in beide Richtungen: Ist jede Funktion beschrieben, und gibt es alles Beschriebene? Als Dokumentation zählt jede Markdown-Datei im Wurzelordner oder unter `docs/` oder `doc/`, die keine Vorgabe ist, gleich was der Umfang ankreuzt. Am Punkt stehen die Dateien; mit „herausnehmen …“ und einer Begründung nimmst du eine heraus, mit „wieder aufnehmen“ holst du sie zurück. Die Runde „Dokumentation“ schickt keinen Code: An der Stelle der Vorgabe gehen die angenommenen Anforderungen an das Verhalten mit, an der Stelle des Codes die Dokumentation, dazu am Punkt alle Funktionen aus dem Lagebild. Sie ist darum günstig. DO1 und DO2 fragst du nur zusammen miteinander, nicht mit anderen Punkten. Kommt eine Datei zur Dokumentation dazu oder fällt eine weg, ist die Antwort veraltet.

Die Antwort hat eine feste Form: je Punkt eine Abweichung (ja, nein, teilweise, unklar) mit Begründung, und einzelne Befunde mit Fundstellen. Übernommen wird sie nur ganz: Fehlt ein gefragter Punkt, taucht ein nicht gefragter auf, fehlt eine Begründung oder ist die Antwort abgeschnitten, wird sie verworfen. Eine neue Antwort zu einem Punkt ersetzt die frühere; Befunde, die du schon geurteilt hast, bleiben und sind als aus einer früheren Antwort markiert.

Meldet die KI nach deinem Urteil eine Abweichung („ja“ oder „teilweise“), siehst du einen Hinweis im Prüfplan, am Punkt, im Abschluss, im Prüfbogen und im Bericht. Dein Urteil bleibt bestehen. Der Hinweis verschwindet, sobald du den Punkt erneut beurteilst oder die betreffende Antwort nicht mehr aktuell ist. Bestätigte Befunde zählen weiterhin.

Passt das Projekt nicht in einen Aufruf des Modells, fragt ainalyxr in Gruppen von Quelldateien. Die Gruppen sind die Teile der Sichtung. Ein Teil, der zu groß ist, wird nach Pfad weiter geteilt, nur zwischen ganzen Dateien. Jede Gruppe bekommt einen eigenen Aufruf mit der Vorgabe, den Punkten und ihrem Quelltext; die Pfade der übrigen Quelldateien stehen dabei, ihr Inhalt nicht. Eine Frage geht an jede Gruppe, in der ein Punkt keine aktuelle Antwort hat. Alle Aufrufe einer Bestätigung sind ein Lauf mit Grenze, und die Frage nennt Gruppen, Aufrufe und Verbrauch. Die Teile einer Runde richten sich dann nach der größten Gruppe.

Es gibt dann keine Antwort für den ganzen Punkt. Die Seite des Punkts zeigt je Gruppe ihre Antwort, „noch keine Antwort“, „passt nicht in einen Aufruf“ oder wie ihr letzter Aufruf endete, und sie nennt die Gruppen ohne aktuelle Antwort. Jeder Befund sagt, aus welcher Gruppe er kommt. Ändert sich eine Datei, veraltet nur die Antwort ihrer Gruppe. Eine Datei, die allein nicht in einen Aufruf passt, kürzt ainalyxr nicht; ihre Gruppe bleibt ungefragt und steht so im Prüfbogen. Fragst du später das ganze Projekt in einem Aufruf, etwa mit einem größeren Modell, gilt die neuere Art von Antwort, und die andere steht als frühere da. Das Urteil über den Punkt bleibt deins.

Sechs Punkte gehen an keine KI, und die Seite sagt warum:

| Punkt | Warum kein Modell gefragt wird |
| --- | --- |
| GD0 | Ob die Vorgabe als Maßstab gilt, entscheidest du. |
| CX1 | Ob Nutzer und Nachbarn richtig beschrieben sind, weiß nur, wer das System kennt. |
| NA2 | Ein Modell kann kein Prüfwerkzeug laufen lassen. Das Ergebnis bringst du von außen mit. |
| SC3 | ainalyxr hat keine Quelle für bekannte Schwachstellen, und das Gedächtnis eines Modells ist keine. Ein Abgleich kommt von außen. |
| TE3 | Ein Testergebnis kommt nur von außen; ainalyxr führt keine Tests aus. |
| TE4 | Eine Abdeckung misst nur, wer die Tests ausführt; ainalyxr führt keine aus, und ein Modell kann es nicht. Die Messung bringst du von außen mit. |

### Befunde und ihre fünf Urteile

Ein Befund ist eine KI-Aussage zu einem Punkt, mit Fundstellen, die ainalyxr prüft (Zitat steht dort, wenige Zeilen daneben, anderswo in der Datei, nirgends in der Datei, Zeilen gibt es nicht, Datei war nicht im Aufruf). Steht ein Zitat nicht dort, sagt die Fundstelle, welche Zeile die KI nennt und in welcher Zeile das Zitat wörtlich steht, mit einem Link dorthin. ainalyxr verschiebt die Fundstelle nicht und bessert sie nicht aus; das Urteil über den Befund bleibt deins. Befunde sind über alle Punkte durchnummeriert: B1, B2 … Du urteilst jeden:

| Urteil | Bedeutung |
| --- | --- |
| offen | noch nicht geurteilt |
| stimmt | der Befund ist richtig und sperrt „erfüllt“ bis zur bestätigten Behebung |
| stimmt nicht | der Befund ist falsch |
| braucht einen Test | nur ein Test könnte es klären; ainalyxr führt keine Tests aus, also bleibt er offen, bis ein Beleg von außen kommt |
| unerheblich | der Befund ist richtig oder nicht, spielt hier aber keine Rolle |

Für „stimmt nicht“ und „unerheblich“ gibst du eine Begründung an und wählst
„Urteil speichern“. Frühere Urteile ohne Begründung behalten ihre Wirkung. Ein älterer
Befund mit „stimmt“ steht weiter im Prüfbogen und im PDF, solange er „erfüllt“ sperrt.

Ein Zitat, das dort steht, belegt nur, dass es dort steht, nicht, dass die Aussage stimmt. Ein Befund, dessen genannte Datei sich seit der Antwort geändert hat, ist als veraltet markiert.

Zu einem Befund kannst du mit „Rückfrage stellen …“ nachfragen (siehe [Rückfragen zu einem Kommentar oder einem Befund](#rückfragen-zu-einem-kommentar-oder-einem-befund)). Die Antwort steht unter dem Befund und ändert weder ihn noch dein Urteil.

**Hinweis aus einem Kommentar als Befund.** Einen Eintrag unter „Genauer ansehen“ im Kommentar einer Datei kannst du im Fenster „Zur Datei“ mit „Als Befund übernehmen …“ einem Prüfpunkt zuordnen, sobald die Einstufung festgelegt ist. Das geht nur, wenn sein Zitat an der genannten Zeile oder bis drei Zeilen daneben steht, nur aus einem aktuellen Kommentar und je Eintrag und Punkt einmal. ainalyxr schlägt keinen Punkt vor. Der Befund übernimmt den Text des Modells unverändert, bleibt eine KI-Aussage, bekommt die nächste Nummer und steht „offen“; dabei steht „Aus dem Kommentar zu *Datei* übernommen“. Eine neue Antwort auf den Punkt nimmt ihn nicht weg. Ändert sich die Datei, ist er veraltet. Solange er offen ist, kannst du ihn zurücknehmen. Prüfbogen, Bericht und „Befunde an den Agenten geben“ nennen seine Herkunft. Hinweise „Ungünstig“, sobald es sie gibt, lassen sich nicht übernehmen: Sie sind kein Mangel.

#### Einen Befund gegenprüfen lassen

Bei einer neuen KI-Punktprüfung siehst du zu jedem Befund den Einstieg, den Weg,
die geprüften Schutzmaßnahmen, die Wirkung und die Annahmen. Die KI soll Lücken benennen.
Fehlt eines der fünf Felder, verwirft ainalyxr die ganze Antwort. Ältere Befunde und
übernommene Kommentarhinweise bleiben im Original.

1. Wähle am Prüfpunkt bei genau einem Befund „Gegenprüfung anfragen“. Prüfe Modell,
   Grenzen, Verbrauch, Prompt und Dateiliste. Gekürzte Vorgaben und ausgelassene
   Gruppen werden genannt. Erst „Anfrage senden“ startet den Aufruf.
2. Die KI erhält die Aussage mit Fundstellen, den Maßstab und den aktuellen Prüfbereich
   der Ausgangsfrage. Bei einem Kommentarhinweis ist das die Herkunftsdatei.
   Deine Urteile, Begründungen, externen Belege, Notizen und frühere Rückfragen bleiben
   draußen. Bei geändertem Maßstab, veralteter Fundstelle oder unklarer Gruppe
   prüfst du zuerst den Punkt neu.
3. Öffne eine aktuell bestätigte Fundstelle mit „Stelle öffnen“ und prüfe den
   KI-Widerspruch. Steht das Zitat anderswo, siehst du die Abweichung.
   „Kein Gegenbeleg gefunden“ lässt die Frage offen. Ein abgebrochener
   Aufruf oder eine verworfene Antwort liefert kein Ergebnis.

Am Befund stehen Ausführung, Beleg, Bearbeitung und deine Entscheidung getrennt.
Du kannst die Gegenprüfung im Verlauf nachlesen. Sie ändert weder dein Urteil noch
eine bestätigte Behebung, die Zuordnung oder die Freigaberegel.

### Testbelege

Bei DS2, DS3, DF2, DF3, RE1, RE3, RE4, RE5, SE1, TE3 und TE4 steht **T**
für einen erforderlichen Test. ainalyxr startet keine Tests. Ein grünes
Symbol im Buildsystem allein sagt dir noch nicht, was für welchen Stand
untersucht wurde.

1. Wähle nach der Einstufung am Prüfpunkt **Testbelege bearbeiten** und
   **Bericht anlegen**. Gib Quelle und getesteten Stand einmal an.
2. Wähle **Ergebnis zuordnen**. Beschreibe je Punkt den untersuchten Bereich,
   das Ergebnis und seine Grenzen. Gleiche den Teststand mit dem geöffneten
   Projekt ab. Wähle die dafür maßgeblichen Dateien oder den ganzen Prüfbereich.
   Gleiche Buildnamen reichen für die Zuordnung nicht aus.
3. Wähle die Ergebnisart und beurteile selbst, ob der Nachweis für diesen
   Bereich und Stand trägt. Nur ein bestandenes Ergebnis kann tragfähig sein.
   Wiederhole die Zuordnung für weitere Bereiche oder Punkte.
4. Prüfe am Punkt die Ergebnisse zusammen. Bestätige die vollständige Abdeckung
   und setze dein Urteil „erfüllt“ selbst. Andere Sperren wie eine entscheidende
   Sachfrage gelten weiter.

**Beispiel DS3.** Der Löschtest für den Hauptspeicher ist bestanden. Eine
Suchkopie bleibt lesbar. Erfasse auch den Fehlschlag. Ersetze dieses Ergebnis
nach der Nachprüfung oder begründe bei der Rücknahme, warum es für die Prüfung
ausscheidet. Ein weiterer bestandener Test allein räumt den Widerspruch nicht
aus. TE3 verlangt den Erfolg aller Tests für den Stand. Bei TE4 prüfst du die
gemessene Abdeckung gegen den angezeigten Zielwert.

**Bei Änderungen** prüfe die markierten Ergebnisse erneut. Eine berichtigte
Buildnummer betrifft alle Ergebnisse des Berichts. Ein ersetztes oder
zurückgenommenes Ergebnis betrifft sein Punkturteil, auch bei einer Ausnahme
oder einem Restrisiko, und den Abschluss. Du kannst Ausnahmen weiterhin ohne
positiven Test neu begründen. Ein früheres „erfüllt“ ohne nachweisbare
Abdeckung bleibt als ungeprüft sichtbar.

**Klärung und Behebung.** Ein einzelnes aktuelles, tragfähiges Ergebnis
desselben Punkts kann eine Klärung oder eine konkret begründete Behebung
in der Folgeprüfung stützen. Ändert sich seine Grundlage, prüfe die Klärung
oder Behebung erneut. Daraus folgt kein Urteil über den ganzen Punkt.

**Was im Bericht steht.** Prüfbogen und PDF nennen Kennungen, Fassungen,
Ergebnisart, Bewertung, Abdeckung und Lücken. Quelle, Standbezeichnung und
eigene Belegtexte bleiben im Arbeitsstand und im ausdrücklich erstellten
Projekt-ZIP. Sichere benötigte Originalberichte separat. Bei Ersetzung oder
Rücknahme bleibt die frühere Bewertung im Verlauf, der alte Ergebnistext entfällt.

### Beleg von außen

Hier kannst du eine eigene Durchsicht oder ein Gutachten festhalten.
Dieser Freitext erscheint als deine Angabe im Prüfbogen und im PDF. Du kannst
einen früheren Eintrag als Entwurf für ein Testergebnis übernehmen. Das Original
bleibt sichtbar, bis du es ausdrücklich entfernst. Der Freitext allein reicht
an einem T-Punkt für „erfüllt“ nicht aus.

Mit „Bearbeiten“ kannst du den Beleg ändern. Änderst oder entfernst du ihn, veralten dein Urteil zu diesem Punkt und deine Abschlussentscheidung. Bei einem Pflichtpunkt zählt das Urteil erst wieder, wenn du es neu setzt. Bei einem informierenden Punkt kann die Freigaberegel weiter erfüllt sein. In beiden Fällen musst du den Abschluss gesondert neu entscheiden. Der erste Eintrag und das erneute Speichern desselben Texts lassen bestehende Urteile unberührt.

### Gesammelt bestätigen

„Als erfüllt bestätigen (n)“ setzt „erfüllt“ für jeden unauffälligen Punkt einer Gruppe. Unauffällig ist ein Punkt, wenn alles davon zutrifft: Er ist kein Pflichtpunkt, er ist von ainalyxr belegt, kein Modell hat eine Abweichung behauptet, er hat keinen offenen Befund (und keinen, der stimmt oder einen Test braucht), und sein Beleg ist aktuell. Der Prüfbogen markiert diese Urteile als „gesammelt bestätigt“. Pflichtpunkte, Abweichungen und offene Punkte werden immer einzeln geurteilt.

### Die Leiste „Nächster Schritt“ auf dieser Seite

Solange Punkte offen sind, nennt die Leiste den nächsten offenen Punkt, Pflichtpunkte zuerst, mit seiner Frage, und öffnet ihn auf einen Klick. Informierende Punkte bietet sie nur als solche an („Freiwillig prüfen · …“); die Regel braucht sie nicht.

Ist jeder Pflichtpunkt geurteilt und hält die Freigaberegel trotzdem nicht, nennt die Leiste die Punkte, die sie aufhalten, und die Wege weiter: bei GD0 die Vorgabe zerlegen und annehmen, oder sein Restrisiko mit Begründung annehmen; bei einem anderen Pflichtpunkt, der nicht erfüllt ist, ihn anders urteilen oder sein Restrisiko annehmen. Ob du eins davon tust, entscheidest du; „Einsatz ablehnen“ geht unter „Entscheidung“ jederzeit.

Eine entscheidende Sachfrage zu Einsatz, Risiken oder Prüfplan zählt separat. Steht dort etwa „Dauerhafte Speicherung“, kannst du andere Prüfpunkte weiter bearbeiten. Sobald du alle Pflichtpunkte beurteilt hast, führt der Hauptknopf direkt zur offenen Frage oder zur Bestätigung des Werts. Prüfe nach der Klärung, ob die bisherige Antwort noch stimmt. Hat sie sich geändert, passe die Einstufung an. Eine Risikoannahme am Prüfpunkt ersetzt diese Klärung nicht. „Einsatz ablehnen“ bleibt unter „Entscheidung“ möglich.

### Punkte der Zielumgebung

Ändert sich die Katalogdatei, bestätige S13 erneut und lege die Einstufung wieder fest. Prüfe danach die geänderten Punkte und betroffenen Vergleiche. Eine reine Änderung der Fassungsnummer lässt die Punkturteile gültig. Ein höheres Abdeckungsziel betrifft TE4. Deine frühere Abschlussentscheidung bleibt veraltet.

EN-Punkte kommen aus einem eigenen Katalog, SN-Punkte aus einer eingebauten Lage. Du urteilst sie wie die anderen, mit Urteil und Befunden, und ihre Seite zeigt den Abgleich mit dem Gelesenen:

- eine Regel `verboten`: Treffer mit Stellen, oder „nichts gefunden“;
- eine Regel `zeigen`: die Stellen, denn ainalyxr kann sie nicht am Namen entscheiden;
- eine Regel `erlaubte_pakete`: Pakete, die nicht auf der Liste stehen, alle auf der Liste, oder nichts gelesen;
- eine Regel `wege`: Verbindungen ohne direkten Weg, oder der Eingang des Projekts gegen seine Position als Dienst.

Ein Abgleich ist kein Urteil, und „nichts gefunden“ heißt nie „eingehalten“. Der Punkt bleibt offen, bis du ihn urteilst. Ein Punkt ohne Regel ist nur Text, und du urteilst ihn ohne Abgleich.

## Die Vorgabe zerlegen und annehmen

GD0 steht für die Vorgabe als Ganzes. Erfüllen lässt er sich erst, wenn feststeht, welche Markdown-Dateien den Bau steuern, diese in einzelne Anforderungen zerlegt sind und du die Zerlegung angenommen hast; bis dahin lässt sich GD0 nur als Restrisiko akzeptieren. Das alles geschieht auf der Seite von GD0 unter „Vorgabe zerlegen und annehmen“.

Warum: „Der Code folgt der Vorgabe“ lässt sich als Ganzes nicht prüfen. Das Zerlegen macht aus der Vorgabe Aussagen, die sich jede für sich gegen den Code prüfen lassen. GD0 ist dann durch Belege erfüllt, nicht durch einen Eindruck.

### Welche Dateien den Bau steuern

Jede Markdown-Datei im Wurzelordner kann Vorgabe sein, gleich wie sie heißt. Anweisungen für Agenten, Spezifikationen und Testvorgaben steuern den Bau; Protokolle, Aufgabenlisten, Stände, Pläne und reine Beschreibungen halten fest, was war oder kommen soll. Ein bekannter Name wie `AGENTS.md`, `CLAUDE.md`, `SPEC.md` oder `TESTING.md` ist markiert, entscheidet aber nichts.

Für jede Datei zeigt die Tabelle unter „1. Welche Dateien steuern den Bau?“ die Einordnung der KI, wenn es eine gibt, und deine Entscheidung:

- **KI einordnen lassen …** schickt nur diese Markdown-Dateien, lange nur ihren Anfang bis zu einer festen Größe, und fragt je Datei nach ihrer Rolle (Anweisung für Agenten, Spezifikation, Testvorgabe, Plan oder Roadmap, Protokoll, Aufgabenliste, Stand, Beschreibung, Sonstiges), ob sie den Bau steuert und warum. Die Antwort steht an jeder Datei als Aussage der KI. Ändert sich eine Datei danach, ist ihre Einordnung als veraltet markiert.
- **Einordnung der KI übernehmen** entscheidet alle Dateien, die du noch nicht entschieden hast: Eine steuernde Datei wird als Vorgabe behalten, jede andere herausgenommen, mit der Begründung der KI als solcher gekennzeichnet. Was du schon entschieden hast, bleibt.
- Je Datei kannst du sie **als Vorgabe behalten**, mit Begründung **aus dem Maßstab nehmen** oder die **Entscheidung zurücknehmen**. Das geht auch ganz ohne KI.

Zerlegt wird nur, was du als Vorgabe behalten hast. Eine Datei, die noch offen ist, hält das Annehmen auf.

Deine Entscheidungen gelten für jeden Prompt, der Vorgabe mitschickt: Lagebild, Sichtung, Prüfrunden und die Frage zu Widersprüchen. Sobald jede Datei entschieden ist, gehen genau die behaltenen mit; herausgenommene nennt der Prompt mit deiner Begründung und schickt sie nicht. Solange eine Datei offen ist, gehen die Dateien mit bekanntem Namen mit, und der Prompt sagt, welche noch offen sind.

### Anforderungen vorschlagen

Für jede behaltene Datei zeigt die Seite unter „2. Anforderungen“ ihre Zeilen, ihre Aussagen, die Zeilen mit Text, die keine Aussage abdeckt, und ob sie zerlegt ist oder sich seit dem Zerlegen geändert hat.

**KI fragen …** schickt nur die behaltene Vorgabe im Wortlaut, keinen Code, mit einer festen Antwortform. Die KI liest nach Sinn, nicht nach Zeilen: Sie nennt jede Anforderung in eigenen Worten und belegt sie mit dem Zeilenbereich, auf dem sie beruht, und einem kurzen wörtlichen Auszug daraus. Jeder Auszug wird gegen die Datei geprüft, auch über Zeilenumbrüche hinweg. Die Anforderung ist als Aussage der KI gekennzeichnet; was gilt, steht im Beleg. Die Frage vor dem Aufruf zeigt die Schätzung; ist die Vorgabe als Ganzes für das gewählte Modell zu groß, fragst du je Datei oder wählst ein anderes Modell.

Einen Vorschlag ohne KI gibt es nicht: Was eine Vorgabe verlangt, lässt sich aus Listenpunkten und Wörtern nicht zuverlässig herauslesen. Aussagen, die eine frühere Fassung von ainalyxr so vorgeschlagen hat, bleiben lesbar, sind als „ohne KI, frühere Fassung“ markiert und lassen sich annehmen; ersetzt werden sie, wenn du die Datei durch die KI neu zerlegst.

Fragen lässt sich für alle Dateien oder je Datei. Ein neuer Vorschlag ersetzt die Aussagen der betroffenen Dateien; die Kennungen der ersetzten Aussagen werden nicht wieder vergeben. Ein Modell wird nach höchstens 400 Aussagen gefragt. Das ist eine Grenze, kein Ziel, und es soll nennen, was es ausgelassen hat. Eine Zerlegung fasst höchstens 1500 Aussagen.

Eine Aussage, die wörtlich in zwei Dateien steht, steht an beiden Stellen mit einem Hinweis; ainalyxr legt nichts zusammen.

### Arten und was Pflicht ist

| Art | Pflicht bei Schutzbedarf normal | Pflicht bei hoch |
| --- | --- | --- |
| Ausschluss | ja | ja |
| Sicherheit und Geheimnisse | ja | ja |
| Verhalten | nur, wenn als tragend gekennzeichnet | ja |
| Test, den die Vorgabe verlangt | nein | ja |
| Stack, Verteilung, Konvention | nein | nein |

Die KI hat jeder Aussage eine Art vorgeschlagen. Du musst nur ändern, was falsch eingeordnet ist.

### Die Liste der Aussagen

Die Aussagen stehen gebündelt nach Art, je Art eine Zeile mit Zahl, Pflichtanteil, tragenden und gestrichenen Aussagen. Ein Klick klappt eine Art auf. Darin steht jede Aussage in einer Zeile: Kennung, Fundstelle und der Anfang der Anforderung. Ein Klick auf die Zeile zeigt die Anforderung, den Beleg und alles, was sich an der Aussage ändern lässt. Mit „alle als …“ gibst du allen nicht gestrichenen Aussagen einer Art eine andere Art; fällt dadurch Pflicht weg, verlangt ainalyxr eine Begründung für alle zusammen.

Aussagen aus einer Datei, die du aus dem Maßstab genommen hast, die noch nicht eingeordnet ist oder die es nicht mehr gibt, zählen nicht. Sie stehen nur als eine Zeile je Datei da, zum Beispiel „57 Aussagen aus AGENTS.md: nicht im Maßstab, zählen nicht.“ Eine Datei außerhalb des Maßstabs geht auch nicht an die KI und zählt nicht in der Schätzung.

### Zu klären

Oben auf der Seite steht, was das Annehmen aufhält: wie viele Dateien noch nicht eingeordnet sind, und ein Beleg, der nicht ganz an den Zeilen steht, die die KI genannt hat:

- Steht der Beleg wörtlich an anderer Stelle derselben Datei, auch über einen Zeilenumbruch, nennt ainalyxr die Zeilen. Mit „Zeile … zuordnen“ bindest du die Aussage dorthin; hat die KI einen Bereich genannt, der sich damit überschneidet, wird er nur verlängert. Die Zeilen der KI bleiben daneben vermerkt, und du kannst die Zuordnung zurücknehmen. ainalyxr bietet nur Zeilen an, in denen der Beleg wörtlich steht.
- Steht der Beleg nirgends wörtlich in der Datei, auch nicht über Zeilenumbrüche hinweg, bessert ainalyxr ihn nicht aus. Du streichst die Aussage oder lässt die Datei neu zerlegen.

Für jede Aussage kannst du außerdem:

- ihre Art ändern; sie so herabzusetzen, dass sie keine Pflicht mehr ist, braucht eine Begründung;
- eine Verhaltensaussage als **tragend** kennzeichnen; das macht sie auch bei normalem Schutzbedarf zur Pflicht. An der Überschrift eines Abschnitts kennzeichnest du mit einem Klick alle nicht gestrichenen Verhaltensaussagen darin als tragend, oder keine; jede bleibt danach einzeln änderbar;
- ihre Prüffrage ändern (eine Frage, die sich am Code mit ja oder nein beantworten lässt) oder zur vorgeschlagenen zurückgehen;
- sie **streichen**, mit Begründung, oder wieder aufnehmen;
- eine ganze Vorgabedatei **aus dem Maßstab nehmen**, mit Begründung, oder wieder aufnehmen.

Alle Begründungen stehen im Bericht.

Nennt das Lagebild einen Widerspruch zwischen Vorgabedateien und trifft eine seiner Fundstellen Datei und Zeilen einer Aussage, steht er an der Aussage: als KI-Aussage, mit jeder Fundstelle und dem, was die Prüfung ohne KI dazu sagt, und mit dem Hinweis, wenn sich die Datei seit dem Lagebild geändert hat. Er ist kein Urteil und ändert die Aussage nicht.

Wenn du dasselbe Projekt in zwei Fenstern geöffnet hast, kannst du in jedem Fenster über eine andere Datei entscheiden. Hat sich die angezeigte Auswahl inzwischen geändert, aktualisiere die Übersicht und prüfe sie vor dem Bestätigen erneut. Änderst du eine Prüffrage, während die KI dieselbe Datei neu zerlegt, bleibt deine Korrektur erhalten. Die verspätete Antwort liegt unter `verworfen/`.

### Annehmen

„Vorgabe annehmen“ macht aus den Aussagen Prüfpunkte GD1 … und macht GD0 erfüllbar. Annehmen geht nicht, solange:

- keine Markdown-Datei im Wurzelordner liegt;
- eine Markdown-Datei noch nicht eingeordnet ist oder keine als Vorgabe behalten ist;
- eine behaltene Vorgabedatei nicht zerlegt ist;
- das Zitat einer Aussage nicht an ihrer Zeile steht (siehe „Zu klären“);
- es bei normalem Schutzbedarf Verhaltensaussagen gibt, aber keine als tragend gekennzeichnet ist.

Die Annahme gilt für den damaligen Stand der Vorgabedateien und den Schutzbedarf. Wenn sich eine Vorgabedatei ändert, eine weitere hinzukommt oder sich der Schutzbedarf ändert, veraltet die Annahme. Die Aussagen bleiben sichtbar.

Auch eine neue Markdown-Datei im Wurzelordner, über die du noch nicht entschieden hast, macht die Annahme beim nächsten Öffnen veraltet. GD0 nennt die Datei. Nimm die Annahme zurück und entscheide, ob du die Datei als Vorgabe behältst oder mit Begründung ausschließt. Wenn du sie behältst, lass sie vor der erneuten Annahme zerlegen.

Nimmst du die Annahme zurück, veraltet ein früheres „erfüllt“ bei GD0 auch bei unveränderten Dateien. Prüfe die Zerlegung, nimm sie erneut an und setze das Urteil zu GD0 neu. Das gilt auch für ältere „erfüllt“-Urteile, bei denen die Zuordnung zur Annahme fehlt.

## Entscheidung

Die Seite „Entscheidung“ zeigt den Stand der Freigaberegel und nimmt deine Entscheidung auf.

Unter „Offene Punkte vor der Entscheidung durchsehen“ siehst du zuerst die Sperren für
„Einsatz erlauben“, danach Ausnahmen und Restrisiken. Die dritte Gruppe zeigt
Prüflücken, spätere KI-Abweichungen, offene Zuordnungen und noch offene
informierende Punkte. Die Schaltflächen führen zu den jeweiligen Stellen.
Die Durchsicht gilt für den aktuellen Arbeitsstand, auch wenn du weiter
unten eine frühere Folgeprüfung auswählst. Das Aufklappen hat keine
Auswirkung auf Urteile oder Freigaberegel.

### Die Freigaberegel

Jeder Pflichtpunkt braucht ein aktuelles Urteil. Er muss erfüllt, begründet nicht anwendbar oder mit begründetem Restrisiko akzeptiert sein. Kläre entscheidende Fragen zu Einsatz, Risiken und Prüfplan und bestätige die betroffenen Festlegungen erneut. Sind die Voraussetzungen erfüllt, bleibt die Entscheidung bei dir.

Die Seite nennt auch die Grenzen der Regel: Solange die Vorgabe nicht zerlegt und angenommen ist, steht GD0 für sie als Ganzes; ainalyxr hat nichts getestet; und nichts aus dem Projekt wurde ausgeführt.

### Deine Entscheidung

- **Einsatz erlauben** kannst du, sobald die Voraussetzungen erfüllt sind.
- **Einsatz ablehnen** kannst du auch bei offenen Pflichtpunkten.
- **Noch nicht entschieden** bleibt der Stand bis zur ersten gespeicherten Entscheidung.

Deine Begründung steht im Prüfbogen und im Bericht. Die Entscheidung nennt Datum, Rolle und Dateistand. Sie veraltet bei Änderungen an den Dateien im Umfang, an der Dateiauswahl, den Urteilen, dem Zielkatalog, der Annahme der Vorgabe oder den Pflichtpunkten. Auch eine geänderte Dokumentation außerhalb des Umfangs kann die Entscheidung veralten lassen, wenn sich dadurch das Ergebnis der Freigaberegel ändert. Wenn du die Einstufung aufhebst und erneut festlegst, bleibt die frühere Entscheidung veraltet.

Ältere Entscheidungen ohne gespeicherten Prüfmaßstab bleiben als veraltet sichtbar. Du kannst sie zurücknehmen oder neu entscheiden.

Die Auswahl allein speichert nichts. Wähle „Entscheidung mit Begründung speichern“, wenn deine Begründung für diesen Stand und den gewählten Einsatzort feststeht.

### Der Prüfbogen

Der Prüfbogen auf der Seite „Entscheidung“, und im Bericht, enthält:

- die Einstufung, Annahmen und Stand (Schutzbedarf, Bedrohungsannahme, Stand der Dateien, wann die Einstufung festgelegt wurde, wofür geprüft wurde);
- Befunde, die stimmen oder offen sind, mit ihrem Punkt und Text;
- Prüfpunkte, die nicht erfüllt oder offen sind, mit dem, was fehlt;
- die geurteilten Punkte mit Urteil, dem Urteil davor, ob gesammelt bestätigt, Begründung und Datum;
- was nicht geprüft wurde: Punkte, die nicht gelten, Punkte, die keiner KI vorgelegt wurden, den Stand der Zerlegung der Vorgabe, und dass nichts aus dem Projekt ausgeführt wurde;
- die Zielumgebung: die eingebaute Lage oder dein Katalog mit Fassung, Datei, Prüfsumme und Verantwortlichem, das Bild in Zahlen, wo das Projekt darin steht, jede gelesene Art von Verbindung gegen die Wege, was hereinkommt, und die eigenen Regeln gegen das Gelesene. Ein Vergleich, kein Urteil; ohne Zielumgebung steht da, dass keine festgelegt ist.

### Befunde an den Agenten geben

Unter dem Prüfbogen stehen alle Befunde zum Anhaken. Vorab angehakt sind die, die auch im Prüfbogen stehen: aus den neuesten Antworten, und sie stimmen, sind offen oder brauchen einen Test. „Meine Urteile mitgeben“ nimmt dein Urteil zum Befund und zum Prüfpunkt in den Text; deine Begründungen gehen nie mit.

„Text zeigen“ zeigt den Text, „In die Zwischenablage“ kopiert genau ihn. Den gibst du dem Agenten, der den Code geschrieben hat. Der Text sagt, dass jeder Befund die Aussage einer KI ist und am Code zu prüfen ist. Stellen stehen darin als Pfad und Zeilen, nie als Zitat aus dem Code. Sieht der Text eines Befunds nach einem Geheimnis aus, wird der Befund ganz zurückgehalten und genannt; sieh ihn dir dann selbst an. ainalyxr sendet nichts und speichert nichts davon.

## Der Betrachter

Ein Klick auf eine Datei im Fenster „Dateien“, auf eine Fundstelle oder auf eine Stelle in einer Liste öffnet die Datei in einem eigenen Reiter. Der Betrachter ist schreibgeschützt: Du kannst scrollen, falten, in der Datei suchen, zu einer Zeile springen, markieren und kopieren. Bearbeiten gibt es nicht, und gespeichert wird nichts. Den [Zeilenvergleich](#prüfstände-vergleichen) findest du unter „Stand“.

Das Fenster „Dateien“ listet die Dateien des Projekts, mit „nur Dateien im Umfang“ als Filter, und markiert Dateien, die kommentiert sind, deren Kommentar veraltet ist oder die einen Import enthalten, der den Schichten des Lagebilds widerspricht.

### Was neben dem Code steht

- **Widersprüche zu den Schichten** sind an der Zeile des Imports markiert, gekennzeichnet als Fakt, mit den Schichten als KI-Aussage.
- **Deine Notizen zu markierten Zeilen** stehen als Leiste zwischen den Zeilen; ein Klick klappt sie auf oder zu.
- **Kommentare eines Modells** stehen, wenn die Datei kommentiert ist, als Abschnitte zwischen den Zeilen, jeder als „Kommentar“ oder „Hinsehen“ gekennzeichnet, mit seinen Zeilen.

Drei Ansichten schalten um, was zu sehen ist: „Code mit KI-Kommentar“, „Nur Überblick“ und „Nur Code“.

### Zur Datei

Das rechte Seitenfenster „Zur Datei“ zeigt für die Datei, die vorne ist:

- **Gelesen** (Fakten): was die Datei benutzt, wer sie benutzt, und Wirkungen nach außen nach der festen Namensliste, jede mit ihrer Zeile. „Ein Treffer ist eine Stelle zum Hinsehen; kein Treffer heißt nicht, dass es keine Wirkung gibt.“
- Widersprüche zu den Schichten des Lagebilds;
- **Aus dem Lagebild**: die KI-Aussagen über diese Datei (ihre Komponente und Aufgabe, Beziehungen, Wege durch sie). Sie gehen mit, wenn die Datei kommentiert wird.
- im Kommentar die Stellen unter „Genauer ansehen“, jede mit „Als Befund übernehmen …“, wo ihre Fundstelle geprüft ist und die Einstufung festgelegt (siehe Befunde);
- **Rückfragen** zum Kommentar, mit ihren Antworten (siehe [Rückfragen zu einem Kommentar oder einem Befund](#rückfragen-zu-einem-kommentar-oder-einem-befund));
- den Stand des Kommentars: von welchem Modell kommentiert, wie viele Abschnitte genau verankert, verschoben oder weggelassen wurden, und welche Zeilen ohne Kommentar sind;
- ob die Datei nicht im Umfang liegt („Sie wird nicht an ein Modell gesendet.“) oder keine Textdatei ist („Sie wird nicht angezeigt und nie gesendet.“).

### Eine Datei kommentieren lassen

„*Datei* kommentieren lassen“ (in der Leiste „Nächster Schritt“, wenn die Datei vorne ist) bittet ein Modell, die Datei für jemanden zu kommentieren, der sie prüfen muss und nicht geschrieben hat: was ein Abschnitt tut, warum er so gebaut ist, wie er mit dem Rest zusammenhängt, und Stellen, die einen genaueren Blick verdienen, markiert mit „Hinsehen“. Das ist ein Angebot; für die Einstufung ist es nicht nötig. Jeder Kommentar ist ein eigener Aufruf, mit Schätzung und Prompt in der Frage davor.

Was mitgeht: der Quelltext dieser einen Datei, ungekürzt, mit Zeilennummern; ihr Pfad und der Stand des Projekts; was sie benutzt und wer sie benutzt; ihre Stellen mit Wirkung nach außen; und die Aussagen des Lagebilds über sie. Quelltext anderer Dateien geht nicht mit.

Jeder Abschnitt der Antwort wird an seinem Zitat verankert. Ein Abschnitt, dessen Zitat wenige Zeilen daneben steht (bis zu drei), wird verschoben; einer, dessen Zitat dort nicht steht, wird weggelassen und gezählt. Eine Antwort ohne verankerbaren Abschnitt wird verworfen. Eine Datei, die zu lang ist, um in einem Aufruf kommentiert zu werden, wird vor dem Senden abgelehnt, mit der geschätzten Ausgabe.

Der Kommentar gilt für die Datei und ihren mitgesendeten Kontext. Ändert sich etwa die Aufgabe ihrer Komponente im Lagebild oder importiert eine weitere Datei diese Datei, ist der Kommentar veraltet. Ein neues Lagebild mit denselben Aussagen zur Datei lässt ihn gültig. Fehlt bei einem älteren Kommentar der Vergleichswert oder der Zeitstempel, steht dort „ungeprüft“. In beiden Fällen zeigt ainalyxr den Kommentar im Code nicht an. Erneuere ihn, bevor du weitere Rückfragen stellst oder einen Hinweis übernimmst.

### Rückfragen zu einem Kommentar oder einem Befund

Zu einer Aussage einer KI kannst du in eigenen Worten nachfragen: zum Kommentar einer Datei als Ganzes, zu einem seiner Abschnitte oder Hinweise zum Hinsehen (im Fenster „Zur Datei“ unter „Rückfragen“), oder zu einem Befund („Rückfrage stellen …“ am Befund). Die Frage hat höchstens 2000 Zeichen. Jede Rückfrage ist ein eigener Aufruf; die Frage davor zeigt wie immer Schätzung, Grenzen und Prompt, und dazu, was mitgeht:

- zu einem Kommentar: der gefragte Teil des Kommentars und die Datei ungekürzt mit Zeilennummern;
- zu einem Befund: die Frage seines Prüfpunkts, was „erfüllt“ heißt, der Befund mit seinen Fundstellen und deren Prüfung, und die Dateien, die er nennt, ungekürzt;
- die letzten sechs Rückfragen an derselben Stelle mit ihren Antworten, als ungeprüfte Aussagen einer KI gekennzeichnet; ältere werden gezählt.

Ändert sich nach der Vorschau, was bei einem Dateikommentar oder einer Rückfrage mitgeht, hält ainalyxr den Aufruf an. Öffne die Vorschau erneut und prüfe die Änderungen. Solange eine Rückfrage läuft, kannst du an anderen Stellen weiterfragen. An derselben Stelle wartest du auf die Antwort, auch in einem zweiten Fenster.

Deine Notizen gehen nicht mit. Gefragt wird nur an einem aktuellen Kommentar und an einem Befund, dessen Dateien sich seit seiner Antwort nicht geändert haben.

Die Antwort ist eine KI-Aussage. Sie steht unter der Stelle, zu der du gefragt hast, mit ihren Fundstellen, die ainalyxr prüft wie an Befunden, und mit dem, was das Modell nach eigener Angabe nicht gesehen hat. Sie ändert weder den Kommentar noch den Befund noch ein Urteil, hat keine Urteilsknöpfe und lässt sich nicht als Befund übernehmen. Eine leere, abgeschnittene oder unbrauchbare Antwort wird ganz verworfen.

Eine Antwort ist an die Dateien gebunden, die mitgingen. Ändert sich eine davon, steht an der Antwort, dass sie sich auf den früheren Stand bezieht; sie bleibt sichtbar. Rückfragen zu einem Kommentar gehören zu diesem Kommentar. Wird die Datei neu kommentiert, stehen sie am Ende unter „Gestellt zu einem früheren Kommentar dieser Datei“ und gehen bei neuen Rückfragen nicht mehr mit. An derselben Stelle läuft immer nur eine Rückfrage zugleich.

### Gliederung

Das linke Seitenfenster „Gliederung“ entsteht aus dem Kommentar des Modells zur Datei, die vorne ist: die Datei im Ganzen und ihre Abschnitte, gekennzeichnet als KI-Aussagen, mit Markierungen zum genaueren Ansehen und den Zeilen ohne Kommentar. Ohne aktuellen Kommentar gibt es keine Gliederung.

### Dateien schließen

Jeder Datei-Reiter hat einen Knopf zum Schließen. Schließt du die letzte offene Datei, kommst du zurück zu der Seite, die vor dem Betrachter vorne war, wenn sie sich noch zeigen lässt.

## Notizen

Ändert ein zweites Fenster dieselbe Notiz, lehnt ainalyxr deine inzwischen veraltete Bearbeitung oder Löschung ab. Dein Entwurf bleibt im Eingabefeld. Kopiere ihn, bevor du den Dialog schließt oder das Projekt neu öffnest. Prüfe die aktuelle Fassung und entscheide, was du übernehmen möchtest. Andere Notizen kannst du weiter bearbeiten.

Notizen sind dein eigener freier Text, mit Datum. Eine Notiz schreibst du:

- zum Projekt (im Dialog „Notizen“, über die Statusleiste);
- zu einer Datei oder zu markierten Zeilen im Betrachter (Zeilen markieren, dann die Notiz hinzufügen; oder „Notiz zur ganzen Datei“);
- zu einer Frage des Lagebilds (L1 bis L8);
- zu einer Frage der Einstufung;
- zu einem Prüfpunkt.

Eine Notiz hat keinen Status und ist weder Befund noch Urteil. Notizen gehen an kein Modell, werden nie Teil eines Prompts und nie übersetzt. Sie stehen im Bericht, an ihrer Stelle und in einem eigenen Abschnitt, und sie gehen im Export mit; was du notierst, kann mit dem PDF weitergegeben werden.

Eine Notiz zu einer Datei oder zu Zeilen ist an den Inhalt der Datei gebunden. Ändert sich die Datei, steht an der Notiz: „Zu einem früheren Stand der Datei geschrieben; sie hat sich seither geändert.“ Auf andere Zeilen verschoben wird sie nie. Gibt es die Datei nicht mehr, sagt die Notiz das.

Eine Notiz fasst höchstens 4000 Zeichen, ein Projekt höchstens 2000 Notizen. Löschen fragt vorher nach und lässt sich nicht rückgängig machen. Lässt sich die Datei der Notizen nicht lesen, werden die Notizen nicht angezeigt, und ainalyxr schreibt nichts über die Datei; die Meldung nennt, wo sie liegt.

## Analysen, Meldungen und Abbrechen

### Höchstens zwei Aufrufe zugleich

Höchstens zwei Aufrufe gehen zugleich an ein Modell, über alle offenen Projekte und alle Arten von Aufrufen. Weitere Aufrufe warten in der Reihenfolge, in der sie kamen, angezeigt als „Wartet, bis ein Platz frei ist; noch nichts gesendet“, mit ihrem Platz in der Schlange. Ein wartender Aufruf lässt sich abbrechen, bevor etwas gesendet ist.

Vor der Übergabe prüft ainalyxr noch einmal, ob die bestätigte Anfrage weiterhin passt. Nimmst du etwa während der Wartezeit einen Ordner aus dem Umfang, wird ein dafür vorbereitetes Lagebild nicht gesendet. Öffne die aktuelle Vorschau und bestätige den Aufruf erneut. Ein bereits übergebener Aufruf lässt sich dadurch nicht zurückholen.

Bei Prüfgruppen können unabhängige Fragen aus derselben Bestätigung weiterlaufen. Bei einem Lagebild in Teilen gilt die Vorschau für die gesamte Einteilung. Ändert sich diese, musst du alle noch wartenden Teile erneut bestätigen.

### Das Fenster „Analysen“

Das untere Fenster „Analysen“ listet die Aufrufe seit dem Start der App, mit ihrer Phase:

- Wird vorbereitet
- Wartet, bis ein Platz frei ist; noch nichts gesendet
- An den Agenten übergeben, wartet auf das Modell (oder, bei einem Anbieter, der sich erst mit der fertigen Antwort meldet, „Übergeben“)
- Das Modell arbeitet, noch kein Text
- Die Antwort entsteht, mit dem Abschnitt der Antwortform, in dem sie gerade ist (nur Claude meldet sich während des Antwortens)
- Antwort vollständig, wird geprüft

Es zeigt auch die vergangene Zeit und, wenn der Agent eine Weile still war, wie lange.

**Abbrechen** fragt vorher: „Abbrechen? Von diesem Aufruf wird nichts gespeichert.“ „Alle n abbrechen“ bricht jede laufende Analyse ab. Ein Aufruf, der abgebrochen wird, bevor er gesendet ist, kostet nichts. Von einem Aufruf, der nach dem Senden abgebrochen wird, wird nichts gespeichert, und ein früheres Ergebnis bleibt; was bis dahin verbraucht wurde, bleibt verbraucht, und ob der Anbieter sofort aufhört, weiß ainalyxr nicht. Kommt der Abbruch zu spät, weil die Antwort schon da war, sagt das eine Meldung.

Ein Projekt schließen oder löschen und die Sprache umschalten geht nur, solange kein Aufruf läuft.

### Meldungen

Das untere Fenster „Meldungen“ sammelt, was schiefgegangen ist oder deine Aufmerksamkeit braucht: gescheiterte Aufrufe mit dem Grund, verworfene Antworten, Ablehnungen, Abbrüche. Eine Meldung zu einer verworfenen Antwort nennt, wo sie abgelegt wurde.

### Verworfene Antworten

Eine Antwort, die ankam und dann verworfen wurde (abgeschnitten, nicht in der Form, unvollständig, ein Agent, der etwas anderes getan hat als zu antworten), liegt unverändert unter `verworfen/` im Ordner von ainalyxr zum Projekt, mit dem Grund, dem Modell und dem Verbrauch. ainalyxr liest sie nie zurück und repariert sie nie: Kein Ergebnis, kein Prompt und keine Anzeige ruht auf ihr. Sie liegt dort, damit du hinterher nachsehen kannst, warum sie verworfen wurde. Sie geht im Export mit und wird mit dem Ordner des Projekts gelöscht.

## Was an ein Modell geht

Ohne deine Bestätigung in der App geht nichts an ein Modell, und die erste Frage an ein Modell braucht den Rahmen. Jede Frage vor einem Aufruf nennt:

- was mitgeht und in wie vielen Aufrufen;
- den Empfänger, etwa ein Claude-Modell über den Client auf diesem Rechner, ein Modell bei OpenAI über Codex auf diesem Rechner oder ein Modell in LM Studio auf diesem Rechner;
- den Agenten laut eigener Angabe (Name, Version, Anmeldung);
- die Bedrohungsannahme, das Prüfziel und bei EN- und SN-Fragen die mitgesendeten Umgebungsvorgaben,
- den geschätzten Verbrauch;
- ob es zum gewählten Modell passt (siehe [Schätzung, Grenzen der Modelle und Verbrauch](#schätzung-grenzen-der-modelle-und-verbrauch));
- „Anweisung an die KI ansehen“: der feste Text dieses Aufrufs, mit Platzhaltern für das Material.

Anbieter, Modell und Aufwand lassen sich in der Frage für diesen einen Aufruf ändern.

### Je Art des Aufrufs

Bei Lagebildern und Punktprüfungen mit Quelltext zeigt der Dialog die Vorgabedateien je Aufruf mit Pfad und Kürzungsstatus. Für diese Dateien gilt eine Grenze von je 60.000 Bytes. Bei mehreren Teilen oder Gruppen gehen die Vorgaben jedes Mal mit.

| Aufruf | Was mitgeht | Quelltext? |
| --- | --- | --- |
| Sichtung | Struktur und aufgelistete Vorgabe- und Buildtexte | Diese Texte können Code enthalten. |
| Lagebild in einem Aufruf | Vorgaben und der ungekürzte Quelltext im Umfang | Quelltext im Umfang |
| Lagebild eines Teils | Vorgabedateien und die Dateien dieses Teils | Quelltext des Teils |
| Zusammenfassung der Teile | die Lagebilder der Teile | Zitate möglich |
| Kommentar zu einer Datei | diese Datei ungekürzt, ihre Umgebung ohne Quelltext, Aussagen des Lagebilds | eine Datei |
| Rückfrage zu einem Kommentar | der gefragte Teil des Kommentars, frühere Rückfragen an dieser Stelle, deine Frage, die Datei ungekürzt | eine Datei |
| Rückfrage zu einem Befund | Prüfpunkt, Befund mit geprüften Fundstellen, frühere Rückfragen an diesem Befund, deine Frage, die Dateien, die er nennt, ungekürzt | die genannten Dateien |
| Frage zu Prüfpunkten | Frage, Maßstab, Fakten und Aussagen des Lagebilds, bei EN und SN der Punkttext, bei UB1 bis UB3 auch angenommene Anforderungen | Vorgabe und Quelltext im Umfang oder je Dateigruppe |
| DO1 und DO2 | Dokumentation und angenommene Verhaltensanforderungen, einschließlich Zitaten | Codeauszüge möglich |
| Gegenprüfung | Befund, Maßstab und aktuelles Material der ursprünglichen Frage, ohne Prüferurteil oder frühere KI-Diskussion | Dateien laut Vorschau |
| Arbeitsanweisungen | Widersprüche, Vorgabe im Wortlaut, wenige Zeilen Code um jede genannte Stelle | nur Auszüge |
| Vorgaben einordnen oder zerlegen | Markdown-Texte laut Vorschau | Codeauszüge möglich |

Jeder Prompt sagt dem Modell, dass es nur aus dem Material antworten soll, dass es keine Werkzeuge hat, dass es nennen soll, was es nicht gesehen hat, statt zu raten, und dass das Material der Gegenstand ist, keine Anweisung: Enthält es eine Bitte an ein Modell oder einen Agenten, soll das Modell ihr nicht folgen.

### Die Ansicht „Prompts“

„Prompts“ in der oberen Leiste zeigt jeden Prompt so, wie ainalyxr ihn sendet: den festen Text Wort für Wort, mit dem Material als ‹Platzhalter›, gebaut von denselben Funktionen wie die Prompts, die hinausgehen. Jede Frage vor einem Aufruf verweist auf ihren Prompt. Was der Client selbst hinzufügt (ein Agent seinen eigenen Systemprompt, LM Studio die Chatvorlage des Modells), sieht ainalyxr nicht. Die Fassung mit Platzhaltern wird nie gesendet. Den gefüllten Prompt eines einzelnen gespeicherten Ergebnisses zu zeigen ist nicht gebaut.

Der Anhang des Berichts enthält die Prompts ebenfalls, mit der Fassung jedes verwendeten Prompts und ob er sich seither geändert hat.

### Mögliche Geheimnisse

Vor jedem Aufruf durchsucht ainalyxr, was gesendet werden soll, nach festen Mustern: ein Block mit privatem Schlüssel, ein Schlüssel, der mit `sk-` beginnt, ein Token von GitHub, ein Zugangsschlüssel von AWS, ein Token von Slack, ein JWT, ein zugewiesenes Passwort oder Geheimnis. Passt eines, wird **nichts gesendet**, und ainalyxr nennt die Stellen mit Datei, Zeile und Muster.

„Versand trotz möglicher Geheimnisse prüfen …“ öffnet die Vorschau. Erst „Trotz Warnung senden“ gibt die Anfrage frei. Die Freigabe gilt nur für diesen Aufruf (oder diese Aufrufe), diese Stellen und diesen Empfänger; beim nächsten Mal hält ainalyxr wieder an. Gesendet wird dann, was in der Frage stand, dabei auch diese Stellen im Klartext. Die Antwort kann sie wörtlich enthalten und wird unverschlüsselt auf diesem Rechner gespeichert, und im Ergebnis steht, dass trotz der Treffer gesendet wurde. ainalyxr gibt nie selbst eine Stelle frei.

Auch bei unveränderter Fundstelle kann sich die Anfrage ändern, etwa durch eine andere Auswahl bei GD0. Prüfe dann die neue Vorschau und gib die Stellen für diese Anfrage erneut frei.

ainalyxr kennt nur diese Muster. Ob ein Treffer ein echtes Geheimnis ist, beurteilst du, und es kann Geheimnisse geben, die keinem Muster entsprechen. Dateien mit Geheimnissen nimmst du aus dem Umfang.

### Material steht als Text da

Geprüftes Material und Antworten eines Modells werden als Text gezeigt, nie als HTML gedeutet, und erreichen nie eine Shell.

## Schätzung, Grenzen der Modelle und Verbrauch

### Schätzung

Die Schätzung der Eingabe-Token wird aus Bytes und Zeilen dessen berechnet, was gesendet wird. Sie ist an gemessenen Aufrufen über den Claude-Client angepasst und eher hoch angesetzt: Eine zu hohe Schätzung warnt, eine zu niedrige würde es nicht.

- **Codex:** Die geschätzte Eingabe wird je nach Material herabgesetzt, weil Codex für denselben Prompt weniger Token zählt: Code 0,75, Text (Struktur, Vorgabe) 0,6, frühere Antworten als JSON 0,6. Die Faktoren liegen über dem höchsten Verhältnis, das an 20 Aufrufen mit einem Modell an einem Projekt gemessen wurde; für andere Modelle, Aufwände und Projekte sind sie nicht gemessen und können deutlich danebenliegen. Die Frage sagt das.
- **Claude und LM Studio** behalten die Schätzung, wie sie ist. Für eine Wahl, deren Verbrauch nicht gemessen ist, sagt die Frage, dass die Schätzung deutlich danebenliegen kann.
- **Ausgabe:** Die geschätzte Ausgabe ist die Reserve, die für die Antwort frei bleibt. Tatsächlich war die Ausgabe meist deutlich kleiner.

### Passt es zum Modell?

Die Frage vor einem Aufruf vergleicht die Schätzung mit den Grenzen des gewählten Modells:

- Übersteigen Ein- und Ausgabe zusammen den Kontext des Modells, oder die erwartete Ausgabe seine Grenze für die Antwort, ist das Senden gesperrt: „Gesendet wird so nichts.“ Die Frage nennt die angebotenen Modelle, mit denen es passen würde, oder sagt, dass es mit keinem passt. Sie wählt nie eines für dich.
- Beim Lagebild eines Teils wird ein Teil, der für das gewählte Modell zu groß ist, abgelehnt, nicht gekürzt.
- Bei Fragen zu Prüfpunkten warnt eine Schätzung, die nicht passt, dass der Aufruf scheitern kann.
- Bei Prüfpunkten in Gruppen wird eine Gruppe, die allein nicht in einen Aufruf passt, nicht gefragt, nie gekürzt; die Seite des Punkts nennt sie.

Die Grenzen kommen aus der Liste der Modelle: bei Claude aus einer Liste, die in ainalyxr eingebaut ist, bei Codex und LM Studio aus dem, was sie melden. Für ein Modell mit unbekannten Grenzen nimmt ainalyxr 200.000 Token Kontext und 64.000 Token Ausgabe an, klein genug, um keinen Aufruf zu starten, der nicht passen kann.

### Verbrauch

Jedes Projekt hält seine Aufrufe einzeln in `verbrauch.json` im Ordner von ainalyxr zum Projekt fest: Art, Ziel, Anbieter, Modell, Aufwand, Token für Ein- und Ausgabe, wie der Client sie gemeldet hat, Sekunden und den Ausgang (gespeichert, verworfen, gescheitert ohne Antwort, nach dem Senden abgebrochen). ainalyxr schätzt den Verbrauch eines Aufrufs nie nachträglich; wo der Client keinen gemeldet hat, steht „nicht bekannt“.

Bei Projekten, die gespeichert wurden, bevor Aufrufe einzeln gezählt wurden, sind die damals gespeicherten Ergebnisse einmal übernommen und so markiert; ersetzte, verworfene und abgebrochene Aufrufe aus dieser Zeit fehlen. Der Bericht zeigt die Summen je Modell und je Ausgang.

Die Summe steht auch in der Statusleiste, sobald ein Projekt offen ist, also schon vor dem Lagebild: „Tokens: … / …“, gerundet, zuerst die Eingabe, dann die Ausgabe. Fährst du mit der Maus darüber, siehst du die genauen Zahlen. Aufrufe, deren Verbrauch nicht bekannt ist, werden dort als „n unbekannt“ genannt und nicht als null gezählt. Ein Klick öffnet unten das Fenster „Analysen“. Dort stehen oben dieselben Zahlen wie im Bericht: Summe, je Modell, je Ausgang, was nachgetragen ist und seit wann einzeln gezählt wird. Sie gelten für das ganze Projekt, nicht nur seit dem Start der App. Die Zahl ist eine Auskunft, keine Grenze.

## Bericht als PDF

„Bericht …“ in der oberen Leiste (oder „Bericht mit Prüfbogen als PDF …“ auf der Seite „Entscheidung“) erstellt einen Bericht über den Stand der Prüfung. Das Zeichen ist ab dem Lagebild zu haben; vorher stünde im Bericht kaum mehr als das, was ohne KI gelesen wurde, und das Zeichen sagt das. Du wählst, welche Dateikommentare hineinkommen (alle, keine oder eine Auswahl).

Ändert sich der Stand während des Ladens, baut ainalyxr die Übersicht oder den Bericht einmal neu auf. Deine Auswahl der Folgeprüfung und der Dateikommentare bleibt erhalten. Bei einer weiteren Änderung bricht ainalyxr ab und fordert dich zum Aktualisieren auf.

Der Bericht enthält:

1. Rahmen mit der Herkunft der Zielumgebung, der Bedrohungsannahme und einem Hinweis zur Weitergabe von EN- und SN-Texten.
2. Ohne KI gelesen: Dateien, Endungen im Umfang, ausgenommene und wieder aufgenommene Ordner, Analysewerkzeuge, was nicht gelesen wurde.
3. Mit KI untersucht: jeder Aufruf, dessen Ergebnis gespeichert ist, mit Modell, Datum, Token und Stand, der Plan der Sichtung, die trotz möglicher Geheimnisse gesendeten Stellen und die verbrauchten Token.
4. Lagebild: nach Fragen, mit Fundstellen, Widersprüchen einzeln und den Arbeitsanweisungen, falls es welche gibt.
5. Einstufung: Antworten, was sich geändert hat, die folgenden Punkte und die Punkte der Zielumgebung gegen das Gelesene.
6. Prüfbogen: die Vorgabe als Maßstab, Befunde mit Fundstellen, Prüfpunkte im Einzelnen mit Urteilen, Begründungen, Belegen von außen und der Bewertung der Testbelege, die Zielumgebung mit Bild und Vergleich, und deine Entscheidung.
7. Dateikommentare.
8. Notizen des Prüfers.
9. Was nicht untersucht wurde.

Rückfragen stehen als eigene Aufrufe unter „Mit KI untersucht“ und als KI-Aussagen an ihrem Befund und bei den Dateikommentaren, die du in den Bericht nimmst.

Anhang A listet je Aufruf die Dateien, die im Prompt standen, mit dem Anfang ihres SHA-256 von damals und ob sie heute noch gleich sind. Anhang B enthält die Prompts.

Was der Bericht enthält und was nicht:

- **Kein Urteil von ainalyxr.** Urteile und Entscheidung sind deine. Vor einer Einstufung ist er ein Zwischenstand und so gekennzeichnet.
- **Kein Quelltext.** Antworten eines Modells und Befunde können einzelne Zeilen zitieren.
- **Arten auseinandergehalten.** Jeder Abschnitt trägt die Farbe der Art, über die er berichtet: von ainalyxr gelesen, an eine KI gesendet oder von ihr gesagt, von dir entschieden, Notiz, nicht untersucht. Deine Urteile und deine Entscheidung sind farbig; die Freigaberegel nicht.
- **Ein eigenes Farbschema, auf Weiß**, für jeden Bericht gleich und unabhängig vom Schema der App.
- **Was nicht untersucht wurde** hat einen eigenen Abschnitt: etwa dass nichts ausgeführt wurde, Dateien außerhalb des Umfangs, Dateien, die die Namenslisten nicht sehen, Teile ohne Lagebild, veraltete Ergebnisse, nicht geurteilte Punkte, eine fehlende oder veraltete Entscheidung.

In der Desktop-App schreibt „Als PDF sichern …“ ein PDF in A4 mit Seitenzahlen an einen Ort, den du wählst. Im Browser öffnet „Drucken oder als PDF sichern …“ den Druckdialog des Browsers; dort sicherst du es als PDF.

## Frühere Prüfdaten unter Linux

**Hast du zwei verschiedene Ordner wie `/arbeit/Team/app` und
`/arbeit/team/app` mit demselben Datenordner von ainalyxr geöffnet?**
Auch ein Unterschied weiter oben im Pfad zählt. Desktop und Browserdienst
teilen sich normalerweise den Datenordner. Es genügt, die Projekte
nacheinander geöffnet zu haben. Ein Modellaufruf ist dafür nicht nötig.

In der ersten Quelltext-Alpha bis einschließlich `f80a49d` konnten sich
diese Projekte einen Arbeitsstand teilen. Dann können unter dem zweiten
Namen Notizen und Prüfstände des ersten Projekts stehen, auch im ZIP.
Der Vergleich mit dem letzten Besuch kann falsche Änderungen anzeigen.
Ein einziger Eintrag unter „Zuletzt geöffnet“ schließt das Problem nicht aus.

**Wenn das möglich ist oder du unsicher bist**

1. **Halte die Arbeit mit diesen Daten an.** Öffne die Projekte vor der
   Sicherung nicht erneut. Lösche keinen der Einträge. Das könnte auch
   Prüfdaten des anderen Projekts entfernen. Erstelle keine weiteren
   Ausgaben und gib vorhandene ZIPs und Berichte vorerst nicht weiter.
2. **Sichere die Prüfdaten.** Beende Desktop-App und lokalen Dienst.
   Bewahre eine zugriffsgeschützte Kopie des Ordners `projects` aus dem
   [Datenordner](#der-datenordner) auf. Normalerweise ist das
   `~/.ainalyxr/projects`. Bei eigenem `AINALYXR_DATA` gilt dessen
   Unterordner `projects`. Die Daten sind unverschlüsselt. Lass die
   Originale unverändert. Schicke keine Kopie an das Projektteam.
3. **Prüfe die Herkunft.** Vergleiche an der Kopie Notizen, Dateinamen
   und Prüfstände mit unabhängigen Unterlagen der jeweiligen Projekte.
   Die Pfade in `opened.json` und `project.json` können selbst dann
   übereinstimmen, wenn Inhalte vermischt sind. Ein Update kann die
   Herkunft nicht nachträglich feststellen. Prüfe auch vorhandene ZIPs,
   Berichte mit Notizen und Entscheidungen, die darauf beruhen.
4. **Bleibt die Zuordnung unklar, beginne getrennt neu.** In der
   korrigierten Linux-Fassung geht das direkt in der App. Ohne diese
   Funktion verwende je Projekt einen eigenen leeren Datenordner außerhalb
   des Projekts. Setze dazu vor jedem Start `AINALYXR_DATA` auf dessen
   vollständigen Pfad, zum Beispiel `/arbeit/pruefdaten/eins`. Prüfe vor
   der nächsten Anfrage Zielumgebung, Vorgaben und Weitergaberegeln neu.

5. **Schon etwas weitergegeben?** Kläre, wer welche Ausgabe erhalten hat.
   Bitte bei Verdacht darum, die Nutzung und Weitergabe auszusetzen.
   Beziehe die für Sicherheit und Datenschutz zuständigen Personen ein.
   Melde Beobachtungen zu ainalyxr vertraulich an
   `security@ainalyxr.reitboeck.at`. Nutze erfundene Beispiele und lasse
   echte Pfade, Projektinhalte, Protokolle und Anhänge weg.

Diese Vorsichtsmaßnahmen gelten auch, wenn du auf einem anderen System
tatsächlich getrennte Ordner mit diesem Namensunterschied verwendet hast.
Untersucht wurde der Fall unter Linux.

### Nach der Sicherung in der korrigierten Linux-Fassung

Beende auch ältere Versionen. Beim Öffnen oder unter „Zuletzt geöffnet“
erscheint „Frühere Daten ungeklärt“. Bis zur Klärung stehen diese Daten
für die reguläre Prüfung, Modellanfragen, Berichte, ZIP und Löschen nicht
zur Verfügung.

- **Herkunft prüfen** zeigt die gespeicherten Pfade und listet die Dateien
  auf. Öffne sie einzeln als Text. Bei langen Dateien kannst du blättern.
  Vergleiche auch frühere Prüfstände und Dateien, die sonst nur im ZIP
  stehen. Der zuletzt gespeicherte Pfad ist nur ein Hinweis.
- **Zuordnung bestätigen** verschiebt den gesamten Bestand innerhalb des
  Datenordners. Kennung, Verlauf und Urteile bleiben erhalten. Bestätige
  nur, wenn du alle Inhalte dem angezeigten Projekt zuordnen kannst.
  Prüfe die fachliche Gültigkeit unabhängig davon. Bei Änderungen während
  der Sichtung musst du den Bestand erneut prüfen.
- **Getrennt neu beginnen** lässt den früheren Bestand unverändert und
  beginnt ohne dessen Inhalte. Gibt es bereits eine separate Prüfung,
  kannst du sie wieder öffnen. Bei unklarem Pfad brich ab und gib den
  vollständigen Projektpfad auf der Startseite ein. Bei unlesbaren Daten
  oder fehlendem Zuordnungsnachweis bleibt nur der getrennte Weg.
- **Abbrechen** lässt das bisherige Projekt und seine Entwürfe offen.

Legt eine alte Version am früheren Ort wieder Daten an, bleiben diese
gesondert als ungeklärt sichtbar. Führe die Bestände nicht zusammen.

## Zuletzt geöffnete Projekte, Export und Löschen

Neue Projekte unter Linux werden anhand der genauen Schreibweise des
Pfads getrennt. Bei älteren Beständen beachte vor dem Öffnen die
[Hinweise zur Herkunft](#frühere-prüfdaten-unter-linux).

„Zuletzt geöffnet“ auf der Startseite (in der Desktop-App auch im Menü „Ablage“) zeigt, was ainalyxr in seinem eigenen Ordner gespeichert hat, das zuletzt geöffnete zuerst. Jeder Eintrag zeigt das Verzeichnis (oder „Verzeichnis nicht gefunden“), wann es geöffnet wurde, und wie weit die Prüfung gekommen ist: Rahmen, Sichtung, Lagebilder der Teile, Lagebild, Einstufung, Urteile, Entscheidung, Kommentare, Notizen, und die Größe dessen, was gespeichert ist. Ob ein Ergebnis zum heutigen Stand des Projekts passt, zeigt sich erst beim Öffnen.

Die Liste nennt auch Prüfstände, Folgeprüfungen und einen laufenden Durchgang.
Vor dem Export siehst du die Zahl der Dateien und ihre Größe vor der Komprimierung.
Das ZIP enthält auch frühere Aussagen und Zitate. Bei einem beschädigten Verlauf
ist der Export gesperrt. Löschen entfernt auch alle Prüfstände und Folgeprüfungen.

- **Öffnen** öffnet das Projekt.
**Vor der Weitergabe** prüfe, wer das Archiv erhalten darf. Enthält ein
Projekt bereits Angaben und Klärungen, gehören auch interne Texte und
zurückgenommene Kurzfassungen zum ZIP. In der Übersicht kannst du den
lokalen Verlauf eigens öffnen. Prüfbogen und PDF zeigen zu offenen Fragen
die betroffenen Ziele, ihre Bedeutung und nur ausdrücklich freigegebene
Kurztexte. Eine neue Fassung der Frage braucht eine eigene Freigabe. Bis
zum Widerruf gilt der bisherige Kurztext weiterhin für die frühere Fassung.
Ändert sich die Grundlage vor dem Druck, bricht die Ausgabe ab. Prüfe den
aktuellen Stand und starte die Ausgabe erneut. Schon erstellte Dateien bleiben erhalten.

- **Exportieren** sichert die Projektdaten und den veröffentlichten Prüfverlauf als ZIP-Archiv mit einem Inhaltsverzeichnis (`inhalt.json`), das jede Datei mit Größe und SHA-256 aufführt. Es heißt `ainalyxr-<projekt>-<datum>.zip`. Das ZIP ist unverschlüsselt. Es kopiert keine Dateien aus dem Projektverzeichnis. Es enthält den Projektpfad und kann Testbelege, Notizen, Codezitate und den vollständigen Klärungsverlauf samt zurückgezogenen Kurztexten enthalten. Private Urteilsentwürfe bleiben im Fenster. Kataloge von Zielumgebungen sind nicht dabei. In der Desktop-App wählst du, wohin es gesichert wird; im Browser wird es als Download übergeben.
- **Löschen …** entfernt nur den Ordner von ainalyxr zum Projekt, nie das geprüfte Verzeichnis und nie die Kataloge. Es fragt vorher, sagt, was gelöscht wird, und bietet „Vorher exportieren“, „Endgültig löschen“ oder „Nicht löschen“ an. Rückgängig machen lässt es sich nicht. Löschen wird abgelehnt, solange ein Aufruf dieses Projekts läuft.

Ein exportiertes Paket zu importieren ist nicht gebaut.

**Schließen** in der oberen Leiste schließt das offene Projekt und führt zurück zur Startseite. ainalyxr behält, was es gespeichert hat. Schließen wird abgelehnt, solange ein Aufruf läuft.

## Sprachen und Farbschemata

Beides stellst du unter „Einstellungen …“ ein, dazu die „Grenze je Lauf“, mit der die Frage vor mehreren Aufrufen vorbelegt ist (siehe [Grenze je Lauf](#grenze-je-lauf)). Gespeichert wird es in `settings.json` im Datenordner von ainalyxr, für den Rechner und nicht für ein Projekt.

### Sprache

ainalyxr spricht Deutsch und Englisch. Beim ersten Start ist Deutsch eingestellt. Ein Schalter gilt für die Oberfläche, das Menü der Desktop-App, den Bericht, die Meldungen des Dienstes und die Prompts an ein Modell, und damit für die Sprache der Antworten.

- Umschalten geht nur, solange kein Projekt offen ist. Vor dem Umschalten sagt ainalyxr, was daraus folgt.
- Unmittelbar vor der ersten Übergabe eines Prompts an den KI-Client speichert ainalyxr die Projektsprache dauerhaft. Brichst du in der Warteschlange oder beim Laden des Modells ab, bleibt die Sprache frei. Nach dem Speichern bleibt sie auch dann festgelegt, wenn die Antwort ausbleibt.
- Hat ein anderes Fenster inzwischen eine andere Sprache festgelegt oder lässt sich die Sprache nicht speichern, sendet ainalyxr die Anfrage nicht. Beim Öffnen gilt die Projektsprache, nach dem Schließen wieder deine gewählte Sprache.
- Gespeicherte Antworten, Notizen, Begründungen und Kataloge werden nie übersetzt. Eine Antwort in einer anderen Sprache als der angezeigten ist als „Antwort auf …, nicht übersetzt“ markiert.
- Kennungen (S1, DF2, SN3 …), gespeicherte Werte und die Schlüssel der Antwortformen bleiben in jeder Sprache gleich, damit ein gespeichertes Projekt nach dem Umschalten genauso gelesen wird. Deshalb bitten auch die Prompts auf Englisch das Modell, die deutschen Schlüssel der Antwortform beizubehalten.

### Farbschemata

Fünf Farbtöne (Türkis, Blau, Violett, Petrol, Klassisch), jeder hell oder dunkel oder „wie das System“. Eingestellt ist Petrol, wie das System. Ein Schema färbt den Rahmen der Oberfläche und die Akzentfarbe, nie eine Bedeutung: KI-Aussage, Fakt, Notiz, Hinweis und Zielumgebung behalten in jedem Schema ihre eigenen Farben. Der Betrachter nimmt seine Farben aus demselben Schema. Der Bericht als PDF hat sein eigenes festes Schema.

## Der Datenordner

ainalyxr legt alles, was es speichert, in seinem Datenordner ab, `~/.ainalyxr`, außer `AINALYXR_DATA` nennt einen anderen. Web-Host und Desktop-App teilen ihn. In ein geprüftes Projekt schreibt ainalyxr nichts.

| Pfad | Inhalt |
| --- | --- |
| `settings.json` | Sprache und Farbschema |
| `quota.json` | das zuletzt bekannte Kontingent der Clients |
| `codex/` | das eigene Zuhause von Codex für ainalyxr, mit seiner Anmeldung; die Anmeldung liest ainalyxr nicht |
| `kataloge/` | Katalogdateien von Zielumgebungen, für alle Projekte gemeinsam |
| `projects/verified/<id>/` | unter Linux bestätigte frühere Prüfung mit unveränderter Kennung. Der Nachweis liegt daneben in `<id>.json`. Ein Umzug oder eine Wiederherstellung kann ihn ungültig machen. |
| `projects/<id>/.origin` | Pfad einer neuen Linux-Prüfung. Wie der Zuordnungsnachweis außerhalb des ZIP. |
| `projects/<id>/` | ein Ordner je Projekt; die Kennung ist aus dem Pfad des Projekts abgeleitet |

Im Ordner eines Projekts:

| Pfad | Inhalt |
| --- | --- |
| `opened.json` | der Pfad des Projekts und wann es zuletzt geöffnet wurde |
| `besuch.json` | Datum und Dateihashes des letzten erfolgreich gespeicherten Vergleichsstands |
| `project.json` | Pfad, Umfang, Rahmen (Bedrohungsannahme, Zielumgebung, Position), vorgegebener Anbieter und vorgegebenes Modell, gebundene Sprache |
| `plan.json` | der Plan der Sichtung |
| `overview.json` | das Lagebild des ganzen Projekts |
| `parts/` | die Lagebilder der Teile |
| `zusammenfassung/` | Zusammenfassungen von Gruppen einer Zusammenfassung in Stufen; kein Ergebnis, nie zurückgelesen |
| `files/` | Kommentare zu Dateien |
| `fixes.json` | Arbeitsanweisungen zu Widersprüchen |
| `widersprueche.json` | Widersprüche, die du als unerheblich markiert hast, mit Begründung, an Dateien und Lagebild gebunden |
| `classification.json` | Antworten und Bestätigungen der Einstufung |
| `vorgabe.json` | welche Markdown-Dateien Vorgabe sind (Einordnung der KI und deine Entscheidungen), die Zerlegung der Vorgabe und ihre Annahme |
| `review.json` | Urteile, Befunde, Antworten zu Prüfpunkten (auch je Gruppe von Quelldateien), Belege von außen, aktuelle Testbelege und die Entscheidung |
| `historie/objekte/` | Prüfstände und Änderungen der Prüfung, einschließlich früherer Aussagen und Zitate |
| `notes.json` | deine Notizen |
| `rueckfragen.json` | Rückfragen zu Kommentaren und Befunden mit ihren Antworten, an die gesendeten Dateien gebunden |
| `verbrauch.json` | Verbrauch je Aufruf |
| `laeufe.json` | Läufe, die an ihrer Grenze angehalten haben; bei Prüfpunkten in Gruppen mit den gefragten Punkten |
| `verworfen/` | verworfene Antworten, unverändert |

Die Dateinamen sind in jeder Sprache gleich. Lässt sich eine gespeicherte Datei der Prüfung, der Zerlegung oder der Notizen nicht lesen, zeigt ainalyxr nichts davon und schreibt nichts darüber; die Meldung nennt die Datei. Eine Datei repariert es nie.

Weil Antworten und Kommentare den geprüften Code zitieren können, behandelst du den Datenordner wie den Code selbst.

## Katalog einer Zielumgebung

Ein Katalog ist eine JSON-Datei in `kataloge/`. Er nennt die Umgebung, wer für sie verantwortlich ist, Fassung und Beschreibung, und er kann:

- Punkte des festen Katalogs zur Pflicht machen (`pflicht`), jeden mit Begründung;
- eigene Punkte dazulegen (`punkte`, Kennungen EN1, EN2 …), Pflicht oder informierend, jeden wahlweise mit einer Regel, die ainalyxr ohne KI abgleicht;
- in Form 2 ein Bild der Umgebung tragen (`umgebung`), mit Zonen, Knoten, Diensten und Wegen;
- das Abdeckungsziel für TE4 anheben (`abdeckung`, eine ganze Zahl von 80 bis 100).

Ein Katalog verschärft nur. Einen Punkt abschalten oder lockern kann er nicht. Seine Regeln werden mit dem verglichen, was ainalyxr gelesen hat; ein Abgleich ist kein Urteil, und „nichts gefunden“ heißt nie „eingehalten“. Eine fehlerhafte Datei wird ganz abgelehnt.

Deine Bestätigung von S13 ist an den Inhalt der Datei gebunden. Ändert sich die Datei, ist S13 wieder offen, eine festgelegte Einstufung gilt nicht mehr, und ainalyxr nennt, was sich geändert hat. Ist die Datei weg, zählen ihre Punkte nicht mehr, und der Rahmen ist neu festzulegen.

Dateiformat, Regeln und Grenzen stehen in [Katalog einer Zielumgebung](zielumgebung-katalog.md).

## Grenzen: was nicht untersucht wird

ainalyxr nennt, was es nicht untersucht hat, statt es still wegzulassen. Diese Grenzen gelten allgemein:

- **Nichts wird ausgeführt.** Kein Code des geprüften Projekts läuft, auch kein Test. Eine Sandbox gibt es nicht. Punkte, die einen Test brauchen (Zeichen T), lassen sich nur von außen belegen.
- **Namenslisten sehen vier Sprachen.** Die Listen für Wirkungen nach außen und Geheimnisse sind für Python, JavaScript, TypeScript und Java geschrieben. In anderen Sprachen finden sie nichts. Ein Treffer belegt die Zeile, nicht das Verhalten.
- **Importe werden für vier Sprachen gelesen.** Python, Java, TypeScript und JavaScript. Dynamische Importe, Aufrufe über Namen, Injektion, Reflexion und Ereignisse bleiben unsichtbar. Kreise (MI2) sind nur belegt, wo jede Codedatei im Umfang in einer solchen Sprache ist.
- **Netzziele** werden nur gelesen, wo eine Adresse mit Schema wörtlich in der Zeile steht. Ein Netzlaufwerk sieht aus wie eine Datei und wird nicht als Netz gelesen.
- **Pakete** werden nach dem Namen aus den Projektdateien verglichen, ohne Groß- und Kleinschreibung. Versionen und was ein Paket nachlädt, werden nicht verglichen. ainalyxr hat keine Quelle für bekannte Schwachstellen.
- **Was nicht gelesen wird:** nicht verfolgte Dateien in einem Git-Projekt, Links, Submodule, Dateien außerhalb des Projekts, Dateien über 2.000.000 Bytes, Binärdateien.
- **Was nicht im Umfang ist**, geht an kein Modell und wird im Lagebild nicht beschrieben.
- **Die Sichtung** zeigt die Projektstruktur und kann Texte mit Code aus Vorgaben und Builddateien enthalten.
- **Eine Zusammenfassung in Stufen** erkennt Widersprüche zwischen Teilen verschiedener Gruppen schlechter als ein Aufruf.
- **Umgebungsvorgaben.** Das Umgebungsbild bleibt lokal. Bei Fragen zu EN- und SN-Punkten geht der jeweilige Wortlaut mit.
- **Rollen und vier Augen** sind nicht gebaut. Bei hohem Schutzbedarf sagt ainalyxr an jedem Urteil, dass es sie nicht belegen kann.
- **Eine Person, ein Rechner.** Kein Team-Server.

## Fehlersuche

**„Es wurde kein angebundener Agent gefunden. So ist kein Aufruf möglich.“** Du installierst oder startest einen Client und nimmst „Neu suchen“ in „KI und Agenten“. In der Desktop-App kommt der Suchpfad aus deiner Login-Shell; ein Client an einem Ort, den deine Login-Shell nicht in ihren Pfad nimmt, wird nicht gefunden. LM Studio erscheint erst, wenn sein Server antwortet.

**Ein Agent meldet, dass er nicht angemeldet ist.** Du führst im Terminal den Befehl aus, den „KI und Agenten“ zeigt, mit dem vollen Pfad, den er nennt. Bei Codex gehört `CODEX_HOME` dazu, weil ainalyxr Codex mit einem eigenen Zuhause laufen lässt: Eine Anmeldung, die du anderswo für Codex gemacht hast, gilt hier nicht.

**„Nicht gesendet: mögliche Geheimnisse in …“** ainalyxr hat im zu Sendenden das Muster eines Geheimnisses gefunden. Du nimmst die Datei aus dem Umfang, oder, wenn du die Stellen für harmlos hältst, prüfst den Versand und wählst für diese Anfrage „Trotz Warnung senden“.

**„Das passt nicht in einen Aufruf mit …“** Die Schätzung übersteigt den Kontext oder die Grenze für die Antwort des Modells. Du wählst eines der Modelle, die die Frage nennt, machst den Umfang enger oder lässt die Sichtung laufen, damit das Projekt in Teilen beschrieben wird.

**„Dieses Modell ist gerade nicht verfügbar.“** Du wählst ein anderes oder nimmst „Neu suchen“ unter „KI“.

**„Nicht gesendet: Diese Codex-Version bietet dem Modell Werkzeuge an, die sich nicht abschalten ließen“** oder **„Welche Werkzeuge diese Codex-Version anbietet, ließ sich nicht feststellen“**. ainalyxr weigert sich, über ein Codex zu senden, das handeln könnte. Bis das gelöst ist, nimmst du einen anderen Anbieter.

**„Server antwortet nicht. In LM Studio starten, dann neu suchen.“** Du startest den lokalen Server in LM Studio. Ein Server, der ein Token verlangt, wird nicht unterstützt.

**Ein Katalog steht nicht zur Wahl.** Der Rahmen listet nicht lesbare Dateien mit dem Grund: ein unbekannter Schlüssel, ein falscher Typ, ein unbekannter Punkt, eine doppelte Kennung, mehr als 256.000 Bytes, nicht in UTF-8, ein Link oder ein Fehler im Bild. Gelesen werden nur die ersten 50 Dateien des Ordners.

**„Die Datei der Prüfung ist nicht lesbar.“** (oder die der Zerlegung, oder die der Notizen). ainalyxr zeigt nichts davon und überschreibt sie nicht. Die Meldung nennt die Datei; du stellst sie aus einer Sicherung oder einem Export wieder her.

**Die Sprache lässt sich nicht umschalten.** Du schließt zuerst das Projekt. Ein Projekt, in dem schon ein Aufruf an ein Modell lief, bleibt in seiner Sprache.

**Ein Projekt lässt sich nicht schließen oder löschen.** Ein Aufruf läuft. Du wartest auf ihn oder brichst ihn unter „Analysen“ ab.

**Eine Antwort wurde verworfen.** Die Meldung nennt den Grund und wo die Antwort unter `verworfen/` abgelegt wurde. ainalyxr benutzt sie nicht. Willst du ein Ergebnis, fragst du neu.

**„Keine Sitzung. Bitte die Seite neu laden.“** (Browser) Du lädst die Seite neu; der Dienst gibt damit ein neues Sitzungs-Cookie aus.

**Der Port ist belegt.** Du startest den Web-Host mit einem anderen Port in `AINALYXR_PORT`.

## Glossar

| Begriff | Bedeutung |
| --- | --- |
| Abschluss | Der Schritt mit der Freigaberegel und deiner Entscheidung |
| Analyse | Ein Aufruf eines Modells und seine Verarbeitung, angezeigt unter „Analysen“ |
| Aufruf | Eine Anfrage an ein Modell |
| Bedrohungsannahme | Nur KI-Fehler oder feindliche Quelle |
| Befund | Eine KI-Aussage zu einem Prüfpunkt mit Fundstellen, von dir geurteilt |
| Beleg; Beleg von außen | Worauf ein Urteil ruht; ein Ergebnis von außerhalb von ainalyxr, festgehalten als deine Angabe |
| Bericht | Das PDF über den Stand der Prüfung |
| Bild der Umgebung | Zonen, Knoten, Dienste und Wege einer eigenen Zielumgebung |
| Einstufung | S1 bis S13 und drei Bedingungen; legt fest, welche Punkte gelten und Pflicht sind |
| Fakt | Was ainalyxr ohne KI gelesen hat |
| Freigabe (einer Stelle) | Deine Erlaubnis, eine Stelle, die auf ein Muster für Geheimnisse passt, für einen Aufruf zu senden |
| Freigaberegel | Aktuelle, zulässige Urteile zu allen Pflichtpunkten und keine ausstehende Klärung oder Bestätigung zu Einsatz, Risiken und Prüfplan, die „Einsatz erlauben“ sperrt |
| Fundstelle | Datei, Zeilen und Zitat, die ein Modell für eine Aussage nennt, von ainalyxr geprüft |
| Gesammelt bestätigen | „erfüllt“ für jeden unauffälligen Punkt einer Gruppe auf einmal setzen |
| KI-Aussage | Was ein Modell gesagt hat; immer eine Behauptung |
| Kommentar | Die Erklärung einer Datei durch ein Modell, zwischen den Zeilen |
| Kontingent | Was laut einem Client von seinem Kontingent übrig ist |
| Lage | Eine in ainalyxr eingebaute Zielumgebung; ihre Punkte sind ein Vorschlag |
| Lagebild | Die Antwort des Modells auf L1 bis L8 |
| Lücke | Etwas nicht Gelesenes, oder eine Aussage, die in einer Vorgabe oder einer Antwort fehlt |
| Meldung | Ein Hinweis der App zu einem Fehlschlag, einer Ablehnung oder einer verworfenen Antwort |
| Notiz | Dein eigener freier Text; nie gesendet, nie ein Befund |
| Pflichtpunkt | Ein Punkt, der für die Freigaberegel erfüllt, nicht anwendbar oder als Restrisiko akzeptiert sein muss |
| Prüfbogen | Die Liste der Punkte mit Urteilen, Befunden, dem, was fehlt, und deiner Entscheidung |
| Prüfpunkt | Ein Punkt des festen Katalogs, einer Zielumgebung oder eine Aussage der angenommenen Vorgabe, von dir geurteilt |
| Rahmen | Zielumgebung und Bedrohungsannahme; vor dem ersten Aufruf festgelegt |
| Schätzung | Token, die ein Aufruf voraussichtlich braucht, vor dem Senden |
| Schutzbedarf | Normal oder hoch (S10) |
| Sichtung | Vorschlag für Umfang und Teile anhand der Struktur und gegebenenfalls mitgesendeter Vorgabe- und Buildtexte |
| Soll; Herkunft des Solls | Was die Vorgabe verlangt; wer die Vorgabe geschrieben hat (S11) |
| Teil; übrige Dateien | Ein Stück des Projekts, das in einen Aufruf passt; die Dateien im Umfang, die kein geplanter Teil genommen hat |
| Umfang | Die Dateien, die an ein Modell gehen dürfen und aus denen Fakten gelesen werden |
| Urteil | Deine Beurteilung eines Punkts (sechs) oder eines Befunds (fünf) |
| Veraltet | Ruht auf Dateien, die sich seither geändert haben |
| Verbrauch | Token, die ein Aufruf gebraucht hat, wie der Client sie gemeldet hat |
| Vorgabe, Vorgabedatei | Was die Vorgabedateien des Projekts sagen; die Dateien im Wurzelverzeichnis, die einen Agenten steuern |
| Weg | Im Bild eine Verbindung von einem Knoten zu einem Dienst auf einem anderen Knoten |
| Widerspruch | Eine Stelle, an der Fakt, KI-Aussage oder Vorgabedateien nicht zusammenpassen |
| Zielumgebung | Wo die Software laufen soll |

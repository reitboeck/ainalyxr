# Projektstand

[English](../en/project-status.md) | [Deutsch](projektstand.md)

**Quelltext-Alpha `0.1.0-alpha.1` für eine Person an einem Rechner.**
Du kannst ein Projekt von der ersten Sichtung bis zur begründeten
Entscheidung prüfen. Plane Zeit für das Lesen der Fundstellen, für
Nachfragen und für Tests außerhalb von ainalyxr ein. Eine Aussage über
die Sicherheit oder Regelkonformität deines Projekts lässt sich aus
der Testabnahme von ainalyxr allein nicht ableiten.

## Was du ausprobieren kannst

- **Ohne Installation** kannst du den [Werkstattfall](technik/werkstatt/auftrag.md)
  auf Papier prüfen.
- **Übung · Kranich** führt dich in der App durch drei Lieferungen und eine
  freiwillige [Gegenprobe](handbuch.md#kranich). Die interaktive Werkstatt steht noch aus.
- **Lokal ohne Modell** kannst du ein Verzeichnis öffnen, Dateien und Fakten
  ansehen, das Einstiegsinterview führen und Sachfragen festhalten.
- **Mit Modellzugang** kannst du das Lagebild erstellen, das die Einstufung
  voraussetzt. Vor dem ersten Senden [Material und Empfänger prüfen](modelle-und-datenschutz.md).

## Was geprüft wurde

Die [Plattformkorrekturen](../../CHANGELOG.de.md) und der Schutz früherer
Linux-Prüfdaten kamen nach `f80a49d` hinzu. Bei der Umstiegsprobe haben
wir mit diesem älteren Stand Prüfdaten zweier erfundener Projekte vermischt.
Unter Ubuntu auf ARM64 und unter WSL 2 blieb der alte Bestand anschließend
gesperrt. Nach getrenntem Neubeginn enthielten die neuen ZIPs nur Daten
des jeweiligen Projekts.

| System | Testumgebung |
| --- | --- |
| macOS 27.3 | Apple Silicon, lokal |
| Windows 11 Pro | x64, lokal |
| Windows Server 2025 | x64, GitHub-Runner für die ersten Plattformkorrekturen |
| Ubuntu 22.04 und 24.04 | x64, GitHub-Runner mit virtuellem Bildschirm. Auf 24.04 brauchte Electron ein eigenes AppArmor-Profil. |
| Ubuntu 24.04 unter WSL 2 | x64, eigener Linux-Dateibestand, gemeinsamer Kernel mit Docker Desktop |
| Ubuntu 24.10 | ARM64, virtuelle Maschine mit eigenem Kernel und befristetem AppArmor-Profil für Electron |

Pro System liefen mit Node.js 24.15.0 und 26.8.1 der [Bau aus dem Quelltext](aus-dem-quelltext-bauen.md),
die [Tests](technik/tests.md), Dienst und Desktop im Parallelbetrieb sowie
die Desktop-Abnahme auf Deutsch und Englisch samt PDF-Inhalt und ZIP-Export.
Die Tests verwenden Ersatzprogramme für Modellzugänge und geben Speicherorte
vor. Die Bedienung der Systemdialoge, echte Modellkonten und der Lernerfolg
bleiben offen. Andere Linux-Distributionen und Intel-Macs wurden
nicht geprüft. Es gibt keine fertigen App-Downloads.

## Was geht

- Rahmen mit Zielumgebung (eingebaute Lagen oder ein eigener Katalog, mit einem
  Bild aus Zonen, Knoten, Diensten und Wegen) und Bedrohungsannahme;
- Sichtung ohne KI und mit dem Plan eines Modells, Umfang mit Ordnerregel,
  Analysewerkzeuge aus dem Umfang gehalten;
- Lagebild mit acht festen Fragen, Lagebilder von Teilen, Zusammenfassung in Stufen für
  Projekte, die nicht in einen Aufruf passen, Widersprüche und Arbeitsanweisungen dazu;
- Einstufung mit dreizehn Fragen und weiteren Bedingungen, vorbelegt mit ihrer Herkunft und
  von dir bestätigt;
- 41 feste Prüfpunkte, Aussagen der Vorgabe als Prüfpunkte (GD1 …), Punkte der
  Zielumgebung (EN …), KI-Fragen je Punkt oder in Runden, bei Projekten, die nicht in einen
  Aufruf passen, je Gruppe von Quelldateien, Befunde mit geprüften Fundstellen,
  gesammeltes Bestätigen des Unauffälligen, die Freigaberegel und deine Entscheidung;
- [44 Hilfethemen](handbuch.md#hilfe-zu-einer-prüffrage) für die festen Punkte, GD0 und die beiden Gruppen eigener Punkte, getrennte private Überlegungen und berichtsfähige Begründungen, freiwillige Durchsicht beim Abschluss
- Sachfragen mit Folgen für Rahmen, Einstufung und Urteile, Weitergaberegeln und Testbelege je Prüfpunkt
- [Gegenprüfung einzelner Befunde](handbuch.md#einen-befund-gegenprüfen-lassen), fünf Angaben je neuem KI-Befund und begründete Urteile bei „stimmt nicht“ und „unerheblich“
- benannte Prüfstände, automatische Stände bei Entscheidungen und der Befundverlauf
  unter [Stand](handbuch.md#prüfstände-und-befundverlauf)
- [Folgeprüfungen](handbuch.md#folgeprüfung) mit festem Bezug, Nachprüfung, Zuordnung und bestätigter Behebung
- Ergebnisse je Durchgang in Übersicht, Prüfbogen und PDF mit offenen Zuordnungen und Prüflücken
- [Prüfstände vergleichen](handbuch.md#prüfstände-vergleichen) mit Auswirkungen auf die Prüfung
  und schreibgeschütztem Zeilenvergleich aus lokalem Git oder einem zweiten Ordner
- Betrachter mit KI-Kommentaren zwischen den Zeilen, Rückfragen zu einem Kommentar oder
  einem Befund, Notizen, Bericht als PDF, Export und Löschen der Daten von ainalyxr;
- Englisch und Deutsch, Farbschemata hell und dunkel;
- Clients: Claude Code, Codex-CLI, LM Studio; höchstens zwei Aufrufe gleichzeitig;
  Kontingent von Codex; vor dem Senden ein Abgleich der Schätzung mit den Grenzen des
  Modells; eine Grenze für den Verbrauch je Lauf, mit Anhalten und Fortsetzen.

## Vorläufige Schätzverfahren

- **Die Schätzung der Eingabe bei Codex** ist je Art des Materials skaliert, nach einer
  kleinen Zahl gemessener Aufrufe. Die Schätzungen für andere Clients stammen aus früheren
  Messungen. Eine Schätzung bleibt eine Schätzung. Der tatsächlich gemeldete Verbrauch wird je
  Aufruf festgehalten.

## Nicht gebaut

- **Projektcode ausführen** ist bewusst ausgeschlossen, auch künftig: keine Sandbox, keine
  Testläufe. Vom geprüften Projekt wird nichts ausgeführt oder angestoßen.
- **Sprachserver.** ainalyxr liest ohne KI über feste Namenslisten und einfaches Parsen.
- **Rollen und Vier-Augen-Prinzip.** Bei hohem Schutzbedarf meldet die Freigaberegel Rollen
  als „nicht belegt“. Eine Person prüft und entscheidet.
- **Einen Pflichtpunkt abwählen.**
- **Einen Teamserver** mit Anmeldung. ainalyxr läuft für eine Person an einem Rechner.
- **Schlüsselbund.** ainalyxr speichert keine eigenen Geheimnisse.
- **Ein exportiertes Paket wieder einlesen.**
- **Verteilung der App.** Der lokale Paketbau auf dem Mac ersetzt keine Signierung für Dritte oder Notarisierung.

## Bekannte Grenzen

- Die Namenslisten für Wirkungen nach außen sind für Python, JavaScript, TypeScript und Java
  geschrieben. In anderen Sprachen finden sie nichts, und die App sagt das.
- Quelltext, der nicht in UTF-8 vorliegt, wird als Latin-1 gelesen und so genannt. Andere
  Codepages erkennt ainalyxr nicht.
- Während eines Aufrufs meldet Claude Code den Fortschritt. Codex und LM Studio melden
  nichts; die App zeigt dann Bewegung, Schritt und Zeit.
- Ein Lagebild in Stufen sieht Widersprüche zwischen Teilen verschiedener Gruppen schlechter
  als eins aus einem Aufruf. Das Lagebild sagt, dass es in Stufen entstanden ist.
- Die Muster für Geheimnisse sind fest. Ein Geheimnis, das auf keins passt, wird nicht
  zurückgehalten.

## Was sich noch ändern kann

Die Formate der gespeicherten Daten und der Kataloge tragen Versionsnummern. Versprochen ist
aber noch nicht, dass Daten eines älteren Builds lesbar bleiben. Prüfpunkte, Prompts und
Antwortformen können sich noch ändern. Ergebnisse, die an eine Fassung des Prompts gebunden
sind, sagen das im Bericht.

Das [Änderungsverzeichnis](../../CHANGELOG.de.md) beschreibt den Stand
je Version. Die [Entwicklungsplanung](../../ROADMAP.de.md) erklärt,
welche Fragen uns beschäftigen. Einzelheiten stehen im
[technischen TODO](technik/TODO.md). Ein Eintrag dort ist kein Versprechen.

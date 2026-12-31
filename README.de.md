<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/branding/logo-dark.png">
    <img src="docs/branding/logo.png" alt="ainalyxr" width="320">
  </picture>
</h1>

[English](README.md) | **Deutsch**

**Versteh, was die KI gebaut hat.**

Mit KI wächst ein Projekt schnell um Tausende Zeilen Code. Wie viel davon
musst du selbst verstehen, um den Einsatz der Software verantworten zu können?

ainalyxr ist ein offenes Lernprojekt zum verantwortlichen Umgang mit
KI-generierter Software. Mit der App prüfst du ein Projekt auf deinem
Rechner. Du verfolgst eine Zusage bis in den Code, vergleichst die Aussagen
der KI mit den Belegen und begründest deine eigene Entscheidung.

**Quelltext-Alpha `0.1.0-alpha.1`** · [Projektstand](docs/de/projektstand.md) ·
[Aus dem Quelltext bauen](docs/de/aus-dem-quelltext-bauen.md)
· Automatisch geprüft auf macOS (Apple Silicon), Windows x64 und Ubuntu x64. Keine fertigen App-Downloads.

**Schon Projekte unter Linux geprüft?** Wenn du zwei verschiedene Projektordner wie
`Atelier` und `atelier` geöffnet hast, können Notizen und Prüfstände beim
falschen Projekt stehen. **Vor dem Löschen, Exportieren oder Weitergeben**
[frühere Prüfdaten sichern und prüfen](docs/de/handbuch.md#frühere-prüfdaten-unter-linux).

[Rundgang in Bildern](docs/de/rundgang.md) · [Unsere Prüferfahrungen](docs/de/prueferfahrungen.md) · [Handbuch](docs/de/handbuch.md)

## Das Zitat stimmt. Und die Schlussfolgerung?

Die KI behauptet, ein archivierter Auftrag könne in der Suche noch als
offen erscheinen. In Zeile 9 steht tatsächlich `Search.update(order)`.
Was macht der Suchdienst mit einem archivierten Auftrag?

<img src="docs/de/bilder/atelier-frage.png" width="620" alt="Befund zu Orders.java, Zeile 9. Das Zitat ist bestätigt. Der Prüfer wählt „braucht einen Test“.">

*Echte App, erfundenes Projekt Atelier, vorbereitete KI-Aussage.*
[Welcher Beleg ändert das Urteil?](docs/de/rundgang.md#der-test)

Den größten Teil von ainalyxr haben KI-Agenten geschrieben. Du kannst also
gern bei uns anfangen. [Was bekommt die KI, wenn sie dir Dateien für die
Prüfung vorschlägt?](docs/de/selbstverstaendnis.md) Folge der Anfrage durch
dieses Repository. Dafür brauchst du weder Installation noch Modellkonto.

## Welchen Auftrag sieht die Frühschicht?

Die **Werkstatt** ist ein eigener Übungsfall. Auch hier geht es um Auftrag
42. Diesmal prüfen wir, was nach einem Neustart noch gespeichert ist.

Die Spätschicht schließt den Auftrag ab. Die Konsole meldet Erfolg. Am Morgen
muss die letzte abgeschlossene Nummer auch nach einem Neustart noch stimmen.
In `Desk.close` steht in der Fassung W17 dieser Ausschnitt.

```java
Disk.save(order);
last = order;
return "SUCCESS";
```

Was passiert, wenn sich die Datei nicht schreiben lässt? Folge dem Aufruf
von `Disk.save` im [Quelltext der Werkstatt](docs/de/technik/werkstatt/material.md).
Welche Stelle belegt deine Antwort? Was würdest du vor dem Einsatz noch prüfen?

[Zum Übungsauftrag](docs/de/technik/werkstatt/auftrag.md) ·
[Danach mit der Musterprüfung vergleichen](docs/de/technik/werkstatt/musterpruefung.md)

Alle Unterlagen sind erfunden. Du kannst die Werkstatt ohne Installation
und Modellkonto auf Papier prüfen.

## Selbst ausprobieren

Im Fall **Kranich** fragt ein Kunde, ob sein Lieferhinweis noch gespeichert
ist. Welche Auskunft brauchst du, bevor du ihm antwortest?

<img src="docs/de/bilder/kranich.png" width="620" alt="Übung Kranich mit der Kundenfrage und der Auswahl der Übungssprache.">

*Eigenständige Übung in der App mit vorbereiteten KI-Aussagen.*
[Prüfe drei Lieferungen](docs/de/handbuch.md#kranich) ohne Modellkonto.

## Die App starten

Verwende Node.js 24.15.0 oder 26.8.1 und pnpm 11.24.0 im Stammordner von
ainalyxr. Node 25 ist ausgeschlossen. [Voraussetzungen und erster Start](docs/de/aus-dem-quelltext-bauen.md)

```shell
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Öffne `http://127.0.0.1:4310` im Browser. Für die Desktop-App kannst du nach
dem Build auch `pnpm desktop` verwenden. Starte mit einem Ordner mit
erfundenen Daten. Ohne Modell kannst du Dateien lesen, die erkannten Fakten
prüfen und im Einstiegsinterview offene Fragen festhalten.

## Vom Verzeichnis zur Entscheidung

1. **Einsatz und Risiken.** Wo soll das Programm laufen? Wem vertraust du und welche Schäden wären möglich?
2. **Prüfumfang.** Wähle den Prüfumfang. Auf Wunsch schlägt ein Modell eine Aufteilung vor.
3. **Projektüberblick.** Ein Modell beantwortet acht Fragen zum Gesamtsystem. Für diesen Schritt und damit für die anschließende Einstufung brauchst du einen eingerichteten Modellzugang.
4. **Prüfplan.** Du bestätigst die Antworten, aus denen sich der Prüfplan ergibt.
5. **Prüfpunkte.** Vergleiche Vorgaben, [festen Katalog](docs/de/fester-katalog.md) und [Umgebungsregeln](docs/de/zielumgebung-katalog.md) mit Code und Testbelegen. Halte Lücken und Gegenbelege fest.
6. **Entscheidung.** ainalyxr zeigt, ob die Voraussetzungen für den Einsatz erfüllt sind. Du entscheidest mit Begründung oder lässt die Entscheidung offen.

Im [Handbuch](docs/de/handbuch.md) findest du alle Schritte, den Prüfbogen,
den PDF-Bericht und die Folgeprüfung nach Änderungen.

## Was bleibt lokal?

ainalyxr führt keinen Code des geprüften Projekts aus. Die Desktop-App öffnet
keinen Port. Der Browser verwendet einen Dienst auf `127.0.0.1`. Prüfdaten und
Projekt-ZIP sind unverschlüsselt. Das ZIP kann Codezitate, Notizen,
Testbelege und den vollständigen Klärungsverlauf enthalten. Prüfe vor
der Weitergabe auch den Bericht auf vertrauliche Inhalte.

Für Modellanfragen unterstützt ainalyxr Claude Code, die Codex-CLI und LM Studio.
Erst nach deiner Bestätigung erhält der gewählte Zugang Material. Schon bei der
Sichtung können neben der Struktur Texte aus Vorgaben und Builddateien mitgehen.
Auch der Wortlaut eigener Umgebungspunkte kann bei ihrer Prüfung mitgehen.
Prüfe Empfänger, Material, Kürzungen, Promptvorlage, Verbrauchsschätzung und
Modellgrenzen. Die Geheimnissuche kann etwas übersehen. Wohin Daten weitergehen
und welche Kosten entstehen, hängt von deinem Zugang ab.
[Was an ein Modell geht](docs/de/modelle-und-datenschutz.md)

## Ein Review bleibt Arbeit

Plane Zeit ein, um Annahmen zu klären, jeden Pflichtpunkt zu beurteilen und
Befunde nachzuverfolgen. Auch der Verbrauch summiert sich. Mehrere
Fragerunden können denselben Quelltext wiederholt an ein Modell senden.
Prüfe vor einer Runde die Schätzung und den bisherigen Verbrauch.

Ein Zitat kann stimmen und der Schluss daraus falsch sein. ainalyxr trennt
gelesene Fakten, Aussagen eines Modells und dein Urteil. Prüfe den Weg durch
den Code, fordere fehlende Tests an und benenne, was offen bleibt. Eine
erfüllte Freigaberegel ersetzt weder einen Testlauf noch eine Sicherheits-
oder Compliance-Prüfung durch Fachleute.

[Verstehen, was die KI gebaut hat](docs/de/verstehen-was-die-ki-gebaut-hat.md)
beschreibt, wie wir selbst mit KI entwickeln und was wir unter
professionellem Vibe Coding verstehen.

## Mitmachen

Welche Zusage könnte eure Software brechen, obwohl alle bisherigen Tests
grün sind? Nimm die Frage mit in die nächste Teambesprechung. Wenn ihr
dabei etwas entdeckt, das euch sonst entgangen wäre, hat sich die Arbeit
für uns schon gelohnt. Auch wenn ihr ainalyxr nie installiert.

Wo kommt ihr mit weniger Aufwand zu einem ebenso gut begründeten Urteil?
Was übersehen wir? [Ein erfundenes Gegenbeispiel](CONTRIBUTING.de.md)
hilft uns, den eigenen Ansatz zu prüfen.

[Hilfe und Austausch](SUPPORT.de.md) · [Mitmachen](CONTRIBUTING.de.md) ·
[Umgang miteinander](CODE_OF_CONDUCT.de.md) · [Sicherheitsprobleme vertraulich melden](SECURITY.de.md)

[Dokumentation](docs/de/README.md) · [Architektur und Tests](docs/de/technik/README.md) ·
[Entwicklungsplanung](ROADMAP.de.md) · [Änderungen](CHANGELOG.de.md)

[Apache License 2.0](LICENSE) · [Hinweise zu Drittsoftware](NOTICE)

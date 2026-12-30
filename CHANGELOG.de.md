# Was sich in ainalyxr ändert

[English](CHANGELOG.md) · **Deutsch** · [Projektstand](docs/de/projektstand.md) · [Entwicklungsplanung](ROADMAP.de.md)

## Noch nicht veröffentlicht

- Unter Windows lassen sich PDF und ZIP auch dann sichern, wenn Electron
  den Dokumente-Ordner nicht findet. Wähle den Speicherort im Dialog.
- Bei der Suche nach Modellprogrammen bevorzugt ainalyxr unter Windows
  direkt ausführbare EXE-Dateien. Das [Handbuch](docs/de/handbuch.md)
  erklärt, wie du Node mit dem Pfad zum Einstiegsskript einrichtest.
- **Sicherheit unter Linux.** Bei zwei unterschiedlichen Projektpfaden,
  die sich nur in der Groß- und Kleinschreibung unterscheiden, konnte ein
  ZIP Prüfdaten des anderen Projekts enthalten. Löschen konnte beide
  Prüfungen betreffen. Neue Prüfungen bleiben getrennt. Frühere Daten sind
  bis zur ausdrücklichen Bestätigung gesperrt. Du kannst sie lokal
  [prüfen oder getrennt neu beginnen](docs/de/handbuch.md#frühere-prüfdaten-unter-linux).

## 0.1.0-alpha.1 · Erste Quelltext-Alpha

Diese Version begleitet dich von der ersten Frage zum Code bis zur
eigenen Einsatzentscheidung. Der [Projektstand](docs/de/projektstand.md)
beschreibt, welche Teile wir geprüft haben und wo die Grenzen liegen.

### Was du ausprobieren kannst

- **Eine Zusage prüfen.** Verfolge im [Rundgang](docs/de/rundgang.md)
  einen Auftrag vom Quelltext bis zur begründeten Entscheidung. Bearbeite
  die [Werkstatt](docs/de/technik/werkstatt/auftrag.md) auf Papier oder
  übe mit [Kranich](docs/de/handbuch.md#kranich) in der App. Für diese
  Beispiele brauchst du kein Modellkonto.
- **Ein eigenes Projekt lesen.** Öffne einen Ordner lokal und halte offene
  Fragen fest. Die Einstufung setzt einen Projektüberblick voraus.
  Dafür brauchst du Zugang zu einem Modell. Vor jedem Aufruf kannst du prüfen,
  [welches Material mitgeht](docs/de/modelle-und-datenschutz.md).
- **Ein Urteil begründen.** Prüfe Aussagen der KI an ihren Fundstellen.
  Ordne Testergebnisse dem geprüften Stand zu und halte Lücken fest.
  Du entscheidest selbst über den Einsatz. Der Prüfbogen lässt sich
  als PDF ausgeben.
- **Nach einer Änderung wieder einsteigen.** Vergleiche den neuen Stand
  mit einem gespeicherten Prüfstand. Prüfe für jeden früheren Befund,
  ob ein Beleg für die Behebung vorliegt.

### Vor dem ersten Projekt

Beim ersten öffentlichen Stand `f80a49d` war der [Bau aus dem Quelltext](docs/de/aus-dem-quelltext-bauen.md)
auf macOS mit Apple Silicon geprüft. Windows, Linux und Intel-Macs waren
damals ungeprüft. Es gab keine fertigen App-Downloads.

Prüfdaten und Projekt-ZIPs sind unverschlüsselt. Die Datenformate können
sich während der Alpha ändern. Ob spätere Fassungen ältere Arbeitsstände
lesen können, ist offen. [Weitere Grenzen](docs/de/projektstand.md)

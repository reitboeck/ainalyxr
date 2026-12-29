# Was die automatischen Prüfungen zeigen

[English](../../en/engineering/qualitaet.md) · **Deutsch** · [Tests](tests.md)

Wenn du eine Stelle im Code verschiebst, kann der Link im Artikel noch
funktionieren und inzwischen auf etwas ganz anderes zeigen. Prüfe deshalb
auch bei reinen Textänderungen die Dokumentation.

## Lokal nachprüfen

In einer frischen Kopie von ainalyxr mit den [Bauvoraussetzungen](../aus-dem-quelltext-bauen.md)
im Projektstamm ausführen. Die folgenden Befehle verwenden keinen Modellzugang.

```shell
pnpm install --frozen-lockfile
pnpm run check:tools
pnpm run check:docs
pnpm build
pnpm test
```

- **Prüfwerkzeuge.** TypeScript und die Tests unter [scripts](../../../scripts)
  prüfen die Werkzeuge selbst, auch mit absichtlich falschen Eingaben.
- **Dokumentation.** Die [Dokumentationsprüfung](../../../scripts/check-docs.ts)
  prüft die relativen Verweise und Sprungmarken unserer Markdown-Dateien,
  Bilder einschließlich der HTML-Bildpfade, die Sprachwechsel in beide
  Richtungen, Entscheidungsnummern und Versionsangaben. In beiden Sprachen
  müssen bei SECURITY, SUPPORT und CODE_OF_CONDUCT die sichtbare Adresse und
  das Linkziel zum vorgesehenen Postfach passen. Die Prüfung deckt die
  hier verwendeten Schreibweisen ab. Externe Links, die Qualität der Übersetzung
  und die Darstellung auf GitHub bleiben redaktionell zu prüfen.
- **Beispiele.** Die README zitiert die Zeilen 9 bis 11 des
  [Werkstattauftrags](werkstatt/material.md). Wir vergleichen sie mit
  beiden nummerierten Fassungen des ersten Stands. Bei Links auf
  TypeScript-Zeilen prüfen wir zusätzlich, ob die erwarteten Ausdrücke im
  angegebenen Bereich stehen. Ändert sich eine Stelle, lies den neuen
  Zusammenhang, passe beide Artikel und dann die Belegliste im Prüfwerkzeug
  an. Ein passendes Zitat allein bestätigt die Schlussfolgerung nicht.
- **Anwendung.** Der Bau prüft unter anderem die typisierten Sprachtexte
  und den gebauten Codebetrachter. Die [Tests](tests.md) prüfen gemeinsame
  Schnittstellen und das Verhalten aller vier Pakete mit erfundenem Material.

## Für GitHub vorbereitet

[Entscheidung 125](entscheidungen.md#125-automatische-prüfungen-für-die-quelltextfassung)
legt den Umfang fest. Die Jobs laufen nur im öffentlichen Repository.
Vor der ersten Veröffentlichung prüfen wir die ausgewählte Fassung
lokal. Die Abnahme auf GitHub steht noch aus.

| Anlass | Was laufen soll |
| --- | --- |
| Pull Request nach `main` oder Push auf `main` | Obige Befehle auf macOS mit Apple Silicon, Node.js 24.15.0 und pnpm 11.24.0 |
| Wöchentlich | Paketmeldungen für den gesamten Bestand und die Produktionsabhängigkeiten |
| Manuelle Prüfung vor einer Veröffentlichung | Beide geprüften Node-Versionen 24.15.0 und 26.8.1 mit vollständiger Desktop-Abnahme und zusätzlich die Paketprüfung |

Die Jobs benötigen nur lesenden Zugriff auf das Repository. Sie hinterlegen
keine Modellzugänge, veröffentlichen keine Pakete und laden keine
Prüfberichte hoch. Für Installation und Paketabfragen benötigen sie
Netzzugang. Die Paketprüfung auf Linux belegt keinen Linux-Betrieb der App.

## Paketmeldungen

`node scripts/check-audit.ts` fragt die konfigurierte Paketquelle ab.
[pnpm audit](https://pnpm.io/cli/audit) übermittelt dafür Paketnamen und
Versionen. Verwende den Befehl für den zur Weitergabe bestimmten
Paketbestand von ainalyxr. Die normalen lokalen Tests kommen mit
erfundenen Antworten aus.

Bei einer hohen oder kritischen Meldung, einer fehlgeschlagenen Abfrage
oder einem widersprüchlichen Bericht scheitert die automatische Prüfung.
Auch geringere Meldungen stehen im Protokoll. Prüfe jede einzeln für
Entwicklung, Bau, Test und ausgelieferte Anwendung. Halte Betroffenheit,
Beleg und weiteren Umgang fest. Eine begründete Risikoentscheidung nach
[Entscheidung 117](entscheidungen.md#117-vorbereitung-der-öffentlichen-quelltext-alpha)
bleibt eine eigene Entscheidung. Der Lauf bleibt bei einem hohen oder
kritischen Treffer rot. Eine leere Meldeliste beweist keine Sicherheit.

## Welcher Quelltext wurde geprüft?

Vergleiche bei der manuellen Prüfung den Commit und die Kennung des
gesamten Dateibaums mit dem unabhängig geprüften Stand. Für das Feld
`reviewed_tree` brauchst du die Baumkennung dieses Stands. In der
geprüften Git-Kopie erhältst du beide Kennungen mit

```shell
git rev-parse HEAD
git rev-parse 'HEAD^{tree}'
```

Bei einer abweichenden Baumkennung stoppt die Vorlage vor Installation
und Paketabfrage. Erst danach laufen Bau, Tests und die
[Desktop-Abnahme](tests.md#desktop-abnahme) mit Ersatzclient in beiden
Sprachen. Mit `AINALYXR_REQUIRE_PDF_TEXT=1` muss auch die Textprüfung
der PDF-Dateien gelingen. Ein grüner Lauf gibt weder den Quelltext
noch eine Anwendung zur Veröffentlichung frei.

# Wohin wir mit ainalyxr wollen

[English](ROADMAP.md) · **Deutsch** · [Projektstand](docs/de/projektstand.md) · [Änderungen](CHANGELOG.de.md)

Wie merken wir bei viel KI-generiertem Code, dass wir eine entscheidende
Frage übersehen haben? Und wie geben wir diese Frage an jemanden weiter,
der die Architektur noch nicht kennt?

## Womit wir anfangen

Im [Rundgang](docs/de/rundgang.md) ändert ein Test das Urteil über einen
Befund. In unseren [Prüferfahrungen](docs/de/prueferfahrungen.md) zeigen
wir, wo wir uns beim Entwickeln von ainalyxr selbst geirrt haben.
Uns interessiert, welche Fragen dir bei der nächsten Prüfung auch ohne
Anleitung wieder einfallen.

## Was wir herausfinden möchten

**Hilft die Übung beim nächsten Projekt?** Die [Werkstatt](docs/de/technik/werkstatt/auftrag.md)
kannst du auf Papier bearbeiten. [Kranich](docs/de/handbuch.md#kranich)
lässt sich bereits in der App spielen. Für die Werkstatt ist ein
[freiwilliger Einstieg in der App](docs/de/technik/werkstatt/pruefweg.md)
bis zur eigenen Entscheidung entworfen. Eine Korrektur sollst du danach
unabhängig beurteilen können.

Für die reguläre Prüfung wollen wir außerdem einen unbekannten Fall in
einem getrennten Testprofil erproben. Hier sollst du nach einer Änderung
an dein früheres Urteil anknüpfen. Beide Wege sind geplant. Ob jemand
das Gelernte übertragen kann, bleibt offen.

**Wo verlangen wir zu viel?** Nimm mit deinem Team eine einzige Zusage
aus einem erfundenen Projekt. Lass jemanden, der sie zum ersten Mal liest,
erklären, welchen Beleg er dafür suchen würde. War eine Hilfe nötig?
Was hättet ihr weglassen können, ohne einen entscheidenden Zweifel zu
übergehen? [Eine solche Beobachtung](SUPPORT.de.md) hilft uns auch ohne
Installation oder Codebeitrag.

## Welche Richtung feststeht

- **Code genauer lesen.** Heute untersucht ainalyxr Text. Künftig sollen
  Werkzeuge für die jeweilige Programmiersprache helfen, etwa beim
  Aufteilen langer Dateien an den Grenzen von Funktionen. Dabei müssen
  alle Zeilen nachvollziehbar berücksichtigt bleiben.
- **Verantwortung im Team klären.** Rollen und das Vier-Augen-Prinzip bei
  hohem Schutzbedarf sind vorgesehen. Die Alpha läuft für eine Person
  an einem Rechner. Eine zweite Prüfung kann sie heute nicht belegen.

## Was noch offen ist

Wie prüfen wir dieselbe Software für mehrere Zielumgebungen? Welche
Informationen müsste eine externe Schwachstellensuche erhalten dürfen?
Das sind offene Fragen. Auch künftig gilt für die Prüfung, dass ainalyxr
keinen Code aus dem untersuchten Projekt ausführt.

Die [technische Planung](docs/de/technik/TODO.md) unterscheidet Aufträge,
offene Fragen und Ideen. Die Reihenfolge hier legt weder Versionen noch
Termine fest. [Wie aus einem Vorschlag eine Entscheidung wird](CONTRIBUTING.de.md).

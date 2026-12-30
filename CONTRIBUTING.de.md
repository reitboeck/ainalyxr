# Mitmachen bei ainalyxr

[English](CONTRIBUTING.md) | **Deutsch**

ainalyxr ist eine Quelltext-Alpha. Im [Projektstand](docs/de/projektstand.md)
siehst du, was du schon ausprobieren kannst.

## Eine Rückmeldung geben

[Hilfe und Austausch](SUPPORT.de.md) erklärt, wohin du dich mit einer
Frage oder einer Erfahrung aus deinem Team wenden kannst. Für alle
Beiträge gelten unsere [Verhaltensregeln](CODE_OF_CONDUCT.de.md).

Bei einem möglichen Sicherheitsproblem gilt die
[Sicherheitsrichtlinie](SECURITY.de.md). Halte die Einzelheiten vertraulich.

Stelle Fragen in **Discussions → Fragen / Q&A**. Für Erfahrungen und
Gegenbeispiele gibt es **Erfahrungen / Experiences**. Auch eine Stelle,
an der du im [Werkstattfall](docs/de/technik/werkstatt/auftrag.md) nicht
weiterkommst, hilft uns. Nenne den Schritt, deine Erwartung und was du
beobachtet hast.

Für reproduzierbare Fehler und konkrete Vorschläge findest du unter
**Issues** je eine zweisprachige Vorlage. Eine Sprache genügt.

Du kannst auch unser [Vorgehen](docs/de/selbstverstaendnis.md) infrage
stellen. Welche Zusage würdest du anders prüfen? Zeig an einem erfundenen
Fall, welche Beobachtung dein Urteil ändern würde. Dafür brauchst du
weder eine Installation noch einen Änderungsvorschlag für den Code.

Verwende nur erfundene Beispiele. Prüfe auch Titel, Dateipfade,
Bilder, Commit-Daten und Anhänge. Behalte echte Projekte, KI-Antworten,
Protokolle, Berichte, Projekt-ZIPs und Zugangsdaten bei dir.

## Wie aus einem Vorschlag eine Änderung wird

1. **Die Frage klären.** In GitHub Discussions können wir verschiedene
   Antworten an einem erfundenen Fall vergleichen. Für einen konkreten
   Fehler oder Vorschlag kannst du direkt ein Issue verwenden.
2. **Offen beraten.** Beschreibe im Issue, wem die Änderung hilft,
   welche Folgen sie hat und woran wir eine Verbesserung erkennen.
   Verlinke die bisherige öffentliche Diskussion, falls es eine gibt.
3. **Entscheiden.** Nach der Diskussion entscheidet der Maintainer über
   die fachliche und technische Richtung. Er begründet, was wir übernehmen,
   zurückstellen oder verwerfen. Wesentliche Entscheidungen halten wir
   [auf Deutsch](docs/de/technik/entscheidungen.md) und
   [auf Englisch](docs/en/engineering/decisions.md) fest.
4. **Prüfen und übernehmen.** Ein angenommener Vorschlag lässt die
   Umsetzung offen. Im Pull Request prüfen wir die konkrete Änderung
   und ihre Belege. Der Maintainer entscheidet über die Übernahme.
   Was in welche Version gelangt, steht im [Änderungsverzeichnis](CHANGELOG.de.md).

Es gibt keine Abstimmung, feste Bearbeitungsfrist oder zusätzliche
Freigaberolle. Die [Entwicklungsplanung](ROADMAP.de.md) zeigt die Richtung.
Vertrauliche Meldungen bleiben außerhalb dieses öffentlichen Ablaufs.

## Bevor du anfängst

Mach ein Issue auf, bevor du Zeit in eine größere Änderung an Ablauf, Katalogen,
Architektur, Abhängigkeiten oder Oberfläche steckst. Widerspricht dein
Vorschlag einer früheren Entscheidung, nenne sie im Issue und erkläre,
welche neue Beobachtung für eine Änderung spricht.

Ein paar Regeln stehen in einem Pull Request nicht zur Verhandlung. Das Produkt steht auf
ihnen:

- Fakten, die ainalyxr gelesen hat, KI-Aussagen und Urteile des Prüfers bleiben sichtbar
  getrennt.
- Kein Aufruf an ein Modell ohne Bestätigung in der App, die zeigt, was mitgeht.
- Vom geprüften Projekt wird nichts ausgeführt oder angestoßen, und eine Sandbox gibt es nicht.
- Leere, abgeschnittene oder formwidrige Antworten werden ganz verworfen, nie repariert.
- „Nichts gefunden“ wird nie als „eingehalten“ gezeigt.
- Geprüftes Material und Antworten von Modellen erscheinen als Text, nie als HTML, und
  gelangen nie in eine Shell.

## Einrichten

Die [Plattformtests](docs/de/projektstand.md) liefen mit Node.js 24.15.0 und 26.8.1 sowie pnpm 11.24.0.
Node 25 ist ausgeschlossen. Der Weg steht unter
[Aus dem Quelltext bauen](docs/de/aus-dem-quelltext-bauen.md). Bevor du einen Pull Request
aufmachst:

```shell
pnpm install --frozen-lockfile
pnpm run check:tools
pnpm run check:docs
pnpm build
pnpm test
git diff --check
```

Die [automatischen Prüfungen](docs/de/technik/qualitaet.md) erklären, wie
du geänderte Codeverweise kontrollierst und welche Belege noch fehlen können.

Tests rufen nie ein Modell auf. Die Tests des Dienstes nehmen einen Stellvertreter
(`apps/service/test/stand-in.mjs`). Schreib Tests für Verhalten und für den Fehlerfall,
nicht für Zeilenabdeckung.

## Texte und Sprachen

Deutsch ist die Ausgangssprache aller Texte der Oberfläche und der Prompts, Englisch gehört
immer dazu. Beide sind typisiert: Fehlt ein Text oder ist einer zu viel, baut ainalyxr
nicht. Siehe [docs/de/technik/sprachen.md](docs/de/technik/sprachen.md).
Kommentare im Code sind auf Englisch. Die technischen Dokumente gibt es auf Englisch und
auf Deutsch (`docs/en/engineering`, `docs/de/technik`); halte beide gleich.

## Abhängigkeiten

Die Liste ist mit Absicht kurz: Node.js, TypeScript, vitest, esbuild, Angular, Monaco und
Electron. Füg keine hinzu, ohne sie vorher in einem Issue zu besprechen. Siehe
[docs/de/technik/abhaengigkeiten.md](docs/de/technik/abhaengigkeiten.md).

## Pull Requests

Halt jeden Pull Request schmal und sag:

- welches Problem er für jemanden löst, der mit ainalyxr prüft;
- auf welcher Entscheidung er steht oder welche neue er braucht;
- was die Tests zeigen und was du von Hand in der App angesehen hast;
- was du bewusst weggelassen hast.

Committe keine Build-Ausgabe, keine Zugangsdaten, keine Antworten von Modellen aus echten
Projekten, keinen Quelltext geprüfter Projekte und keine Pfade deines Rechners.

## Mit KI geschrieben

Willkommen. Eigentlich sogar erwartet. Du bleibst dafür verantwortlich, jede Zeile zu
verstehen, die du einreichst, den ganzen Diff gelesen zu haben und dieselben Belege zu
liefern wie für Code, den du selbst getippt hast. Genau darum geht es in diesem Projekt:
[Verstehen, was die KI gebaut hat](docs/de/verstehen-was-die-ki-gebaut-hat.md).

## Lizenz

Wer einen Beitrag zur Aufnahme einreicht, stimmt zu, dass er unter der Apache License 2.0
des Repositorys steht.

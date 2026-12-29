# Sicherheitsrichtlinie

[English](SECURITY.md) | **Deutsch**

## Welcher Stand

ainalyxr ist junge Software. Sicherheitskorrekturen gehen auf den neuesten Stand von
`main`. Ältere Commits und selbst gebaute Pakete werden nicht eigens gepflegt. Öffentlich
verteilte, signierte Programme gibt es noch nicht.

## Eine Schwachstelle melden

**Bitte halte Details vertraulich.** Verwende dafür weder öffentliche
Issues und Pull Requests noch Diskussionen oder Kommentare.

1. Öffne im Repository **Security** und wähle **Report a vulnerability**,
   wenn du die Option siehst. Die [GitHub-Anleitung](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/report-privately)
   erklärt, wie du die Meldung vertraulich einreichst.
2. Falls du das private Formular nicht nutzen kannst, schreibe dem
   Maintainer an [security@ainalyxr.reitboeck.at](mailto:security@ainalyxr.reitboeck.at).
   Dieses Postfach ist ausschließlich für Sicherheitsmeldungen vorgesehen.

Nenne die betroffene Version oder den Commit, das Betriebssystem, die
beobachtete Wirkung und Schritte mit einem kleinen erfundenen Beispiel.
Lass echte Projektdateien, KI-Antworten, Exporte, Protokolle, persönliche
Pfade, Schlüssel und Zugangsdaten auch in der privaten Meldung weg.

Eine brauchbare Meldung wird bestätigt, untersucht und je nach Schwere mit dir abgestimmt
veröffentlicht. Das Projekt ist vor der ersten Version. Eine feste Antwortzeit gibt es nicht.

## Wo sich Suchen lohnt

ainalyxr liest Code, dem es nicht traut, und schickt Teile davon an Modelle, deren Antworten
es auch nicht traut. Besonders hilfreich sind Meldungen zu:

- dem lokalen Dienst: Er lauscht nur auf `127.0.0.1` und nimmt nur seine eigenen Hostnamen
  an. Jeder Weg, ihn von einem anderen Rechner oder einem anderen Ursprung zu erreichen;
- der Electron-Hülle: Fenster in der Sandbox, kein Netzport, Befugnisse von Preload und IPC;
- geprüftem Material oder Antworten eines Modells, die als HTML dargestellt werden, in eine
  Shell gelangen oder als Link verfolgt werden;
- Lesen außerhalb des geöffneten Verzeichnisses, Folgen symbolischer Verknüpfungen oder
  Schreiben ins geprüfte Verzeichnis;
- einem Aufruf an ein Modell ohne Bestätigung in der App, oder mit mehr Material, als die
  Bestätigung gezeigt hat;
- Prompt-Injection aus einem geprüften Projekt, die ändert, was ainalyxr als Fakt oder Urteil
  speichert;
- Katalogdateien, die angenommen werden, obwohl sie fehlerhaft sind, oder die einen
  Prüfpunkt abschalten;
- Ergebnissen, die nach einer Änderung an einer Datei nicht als veraltet markiert werden.

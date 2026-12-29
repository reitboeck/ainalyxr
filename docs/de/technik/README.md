# Technische Dokumentation

[English](../../en/engineering/README.md) | [Deutsch](README.md)

Für Entwickler, die an ainalyxr mitarbeiten. Für Nutzer gibt es die
[deutsche](../README.md) und die [englische](../../en/README.md) Dokumentation.

Ältere Prüfprotokolle nennen kurze Commitkennungen aus dem privaten
Archiv. Die Quelltext-Alpha beginnt mit einer eigenen Historie. Der
Versionswechseltest mit dem damaligen Dienst setzt eine gesondert gebaute
Altversion voraus und gehört nicht zu `pnpm test`.

- [Entscheidungsprotokoll](entscheidungen.md): jede Produktentscheidung, nummeriert.
  Kommentare im Code zitieren Einträge als „decision N“. Verbindlich.
- [Katalogregeln](katalog.md): Prüfpunkte, Einstufung, Pflichtregeln, Urteile, die
  Freigaberegel. Verbindlich, soweit der Code sie umsetzt.
- [Architektur](architektur.md): Pakete, Hosts, Datenfluss, Vertrauensgrenzen.
- [Abhängigkeitsmatrix](abhaengigkeitsmatrix.md) mit den Folgen von Änderungen für die Prüfung.
- [Prüfstände und Befundverlauf](pruefstaende.md) verbindet den Vergleich zweier Stände
  mit der Folgeprüfung. Alle fünf Stufen einschließlich Bericht sind umgesetzt.
- [Gegenprüfung und Abnahme](gegenpruefung.md) beschreibt die Befundform, ihre Grenzen und die Prüfung der fünf Stufen.
- [Vorwissen im Prüfablauf](pruefablauf.md) und [Konzept für die Prüfunterstützung](pruefunterstuetzung.md)
  untersuchen den Einstieg und die Urteilsbildung. Die beiden Texte dokumentieren die ursprüngliche Planung.
- [Fünf Prüfpunkte an einem Beispielprojekt](pruefbeispiele.md) zeigt die Hilfetexte
  der Stufe 3, die Handbuch und Prüfpunkte gemeinsam nutzen.
- [Architektur der Prüfunterstützung](pruefunterstuetzung-architektur.md)
  verbindet Verstehen, Lernen und Anwenden mit den Prüfentscheidungen. Die Hilfe deckt alle festen Punkte und die Entscheidungen im Ablauf ab.
  [Gegenprüfung der 44 Hilfethemen](hilfen-pruefung.md) enthält die Prüfmatrix.
  [Erster Prüfdurchlauf](erstdurchlauf.md) folgt dem Werkstattauftrag bis zum Abschluss und Wiederöffnen.
  [Erprobung](erprobung.md) enthält Aufgaben und Beobachtungsbogen für Stufe 5.
- [Übungsprojekte und begründete Urteile](uebungsmodus.md) und
  [Architektur für Übungen und Urteilshilfen](uebungsmodus-architektur.md)
  erläutern die sechs Festlegungen aus [Entscheidung 114](entscheidungen.md#114-übungsmodus-und-urteilshilfen).
  [Entscheidung 115](entscheidungen.md#115-werkstattauftrag-der-stufe-a) legt den Werkstattfall für Stufe A fest.
  [Arbeitsblatt](werkstatt/auftrag.md) und [Redaktionsunterlagen](werkstatt/redaktion.md)
  liegen vor. Die [Urteilshilfe der Stufe B](entscheidungen.md#116-freiwillige-urteilshilfe-und-durchsicht)
  ist in echten Projekten verfügbar. Kranich ist in der App spielbar.
  Der [vollständige Werkstattweg](werkstatt/pruefweg.md) ist konzipiert. Die Erprobung mit Erstnutzern steht aus.
- [Automatische Prüfungen](qualitaet.md) für Code, Belegstellen, Sprachen und Abhängigkeiten.
- [Tests](tests.md): was wie getestet ist, und was nicht.
- [Abhängigkeiten](abhaengigkeiten.md): die beschlossene Liste und die Regeln, sie zu ändern.
- [Sprachen](sprachen.md): Deutsch als Ausgangssprache, Englisch, und wie weitere
  dazukommen.
- [TODO](TODO.md) trennt die entschiedene Richtung und die Aufträge von offenen Fragen, Ideen und Lücken.

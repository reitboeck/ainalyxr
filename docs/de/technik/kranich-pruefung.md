# Kranich aus Sicht eines Einsteigers

[English](../../en/engineering/kranich-pruefung.md) | [Deutsch](kranich-pruefung.md)

Durchlauf vom 28.12.2026 zur [Entscheidung 121](entscheidungen.md#121-belege-und-nachträgliche-hilfe-bei-kranich).
Die folgenden Abschnitte nennen die Auflösung. Zum eigenen Ausprobieren mit
[dem Handbuch](../handbuch.md#kranich) beginnen.

## Methode und Grenzen

Die gebaute Electron-App lief mit getrennten lokalen Testprofilen und
Ersatzprogrammen für Modellclients. Die Prüfung folgte den sichtbaren
Unterlagen und hielt auch absichtlich falsche Einschätzungen fest. Die
Musterprüfung wurde separat geöffnet. Der Fall war dem Prüfenden bereits
bekannt. Der Durchlauf zeigt, welche Schlüsse und Bedienwege die App zulässt.
Er misst weder Lernerfolg noch die Häufigkeit von Missverständnissen.

## Prüffolge

| Schritt | Eigener Versuch | Beobachtung und Konsequenz |
| --- | --- | --- |
| K1, G1 | Beide Tests grün. Ich halte die Löschung zunächst für erfüllt. | T prüft H und die Suche. S.03 filtert Treffer ohne Hauptsatz aus. Der leere Suchbildschirm unterscheidet zwei Zustände von I nicht. Der Bogen erhält das frühe Urteil mit den damaligen Lücken. |
| Vorgabe | AGENTS.md 02 verweist auf eine Anlage, die in GD0 fehlt. | Original anfordern, Nachtrag und Geltung prüfen, beide Stammtexte auswählen. G beschränkt die Frage auf die Hauptablage. G2 mit R7 abgleichen. |
| Einstufung | Ich verwechsle die leere Suche mit fehlender Dauerhaftigkeit und verneine S5. | Mit den übrigen Referenzantworten entstehen 28 feste Pflichtpunkte. Nach der Fundstellenhilfe und Prüfung von O3 entscheide ich erneut. Bei Ja sind es 31 einschließlich DS3. |
| N1 | Ich trenne die Beobachtungen vor und nach Wiederholung. | Am 2. Mai um 02:05 bleibt die frühere Nachricht in F. Um 02:17 steht der Inhalt wieder in I. N1a belegt die Kopie, N1b zusammen mit N1a die Rückkehr. |
| K2 | Ich will den Altbestand mit N2-Neu als behoben bestätigen. | Die ursprüngliche Fassung bestätigte die Behebung. Jetzt bleibt die Einschätzung erhalten und der Befund offen. N2-Alt widerspricht der Behebung. N2-Lokal deckt den zweiten Knoten nicht ab. N2-E betrifft den normalen Eingang. |
| K3 | Ich ordne das Ergebnis N3-P nur T zu. | Zuvor reichte eine beliebige Datei. Jetzt fehlt die Zuordnung zu D3 und L3. Bei korrigierter Zuordnung bleibt das alte Urteil erhalten und erfordert eine neue Einschätzung. |
| K3, Gegenprüfung | Ich folge der frühen Vorschau in D3.06 bis zur Schreibentscheidung. | D3.08 übergibt den Schlüssel. D3.12 liest neu. P3 ist damit nicht belegt. Bei vollständigem N3 und bestätigter Abdeckung trägt die Belegprüfung für DS3. Z3 widerlegt die Aussage über alle Tests. |
| Spätere Hilfe | K1 erst nach Beginn der Folgeprüfung auflösen. | Hilfe bleibt aufrufbar. Die spätere Markierung verändert weder den früheren Prüfstand noch die aktuelle Lieferung. |
| X | Ich prüfe jede Zeile auf den Stand. | N2-Parallel gehört zu R-23. Die unterbrochene Wiederholung auf R-31 bleibt offen. Der frühere Nachtest steht in X nicht zur Verfügung. |

## Fachlicher Umfang der Zuordnung

Die [Zuordnung im Kern](../../../packages/core/src/practice-evidence.ts) verwendet
die nummerierten Auszüge des erfundenen Falls. Diese Auswahl ist eine
redaktionelle Festlegung für die Übung. Sie lässt sich nicht auf beliebige
Prüfprojekte übertragen. Anstelle der angegebenen Auszüge ist der gesamte
Prüfbereich möglich. Erst die Person beurteilt die Tragfähigkeit.

| Ergebnis | Geprüfter Weg | Maßgebliche Auszüge |
| --- | --- | --- |
| G1-H / G1-S | Hauptsatz / Kundensuche | T und L1 / T und S |
| N1a / N1b | Restbestand / Wiederkehr | D1 und L1 |
| N2-Neu / N2-Alt | neue Arbeit / Altbestand | D2 und L2 / zusätzlich M2 |
| N2-Lokal / N2-Parallel | ein Prozess / zwei Prozesse | J, D2 und L2 |
| N2-E | späte Antwort am Eingang | P, D2 und L2 |
| N3-M / N3-L | Übernahme / Löschung | M3 / L3 |
| N3-W / N3-P | erneute Zustellung / bereits laufender Schreiber | D3 und L3 |
| N3-E / N3-F | späte Antwort am Eingang / bei Wiederholung | P, D3 und L3 / J, D3 und L3 |
| N3-Z / N3-S | Fristgrenze / Kontrollmessung | L und L3 / S und L3 |
| Z3 | Reihenfolge der Anzeige | B |

Der [Desktop-Test](../../../apps/desktop/test/acceptance.ts) sichert den Weg
in beiden Sprachen ab. [Kern](../../../packages/core/test/practice.test.ts)
und [Dienst](../../../apps/service/test/practice.test.ts) prüfen Sonderfälle.
Bei der moderierten Erprobung besonders beobachten, ob Einsteiger von selbst
eine direkte Messung verlangen, den zweiten Knoten erkennen und in X den
Bericht der anderen Lieferung zurückweisen.

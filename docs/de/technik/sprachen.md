# Sprachen

[English](../../en/engineering/languages.md) | [Deutsch](sprachen.md)

Deutsch ist die Ausgangssprache von ainalyxr, Englisch die erste weitere Sprache;
weitere müssen möglich bleiben. Sprachen sind eingebaut und typgeprüft, nie zur
Laufzeit geladen.

## Was die Sprache umfasst

Ein Schalter in der Statusleiste umfasst alles, was ainalyxr zeigt oder sendet: die
Oberfläche, das Desktop-Menü, den Bericht als PDF, die Meldungen des Dienstes und die
festen Prompts und mit ihnen die Sprache der Antworten. Die Einstellung liegt in
`settings.json` im Datenordner von ainalyxr, nicht bei einem Projekt.

Die Sprache wird nur umgeschaltet, solange kein Projekt offen ist, nach einer Frage,
die sagt, was folgt. Ein Projekt ist an die Sprache seines ersten Aufrufs eines
Modells gebunden und wird beim Öffnen in ihr gezeigt. Erst unmittelbar vor
der ersten Promptübergabe speichert der Dienst die Sprache unter der
Projektsperre in `project.json` (105).

Nichts, was schon geschrieben ist, wird übersetzt: Gespeicherte Antworten der Modelle,
Notizen, Begründungen und Zielumgebungs-Kataloge bleiben in ihrer Sprache. Keine KI
übersetzt nachträglich etwas. Eine Antwort in einer anderen Sprache als der der App
wird markiert.

In jeder Sprache gleich: gespeicherte Werte, Kennungen (S1, MI2, SN3 …), die Schlüssel einer
Antwortform (`befunde`, `fundstellen` …), die Schlüssel und Regelwörter eines Katalogs
und die Wörter, mit denen eine Regel oder Antwort verglichen wird. Ein gespeichertes
Projekt liest sich nach dem Umschalten gleich.

## Anzeigenamen und Verweise

Nach [Entscheidung 122](entscheidungen.md#122-verständliche-namen-in-der-oberfläche)
führt bei der regulären Prüfung die Aufgabe. Die Kennung bleibt das Ziel für Suche,
Navigation, Speicherung und Anfragen. [Die Anzeige](../../../apps/ui/src/app/names.ts)
unterscheidet Prüfpunkte, Fragen zum Prüfplan und Abschnitte des Projektüberblicks.
Die beiden Sprachdateien im jeweiligen Ordner unter `apps/ui/src/app/i18n` heißen
`names.ts`. Die Wirkung einer Antwort wird dort erklärt. Welche Punkte gelten,
berechnet weiterhin `pointsFor` im Kern.

Für eine feste Aufgabe steht etwa „Löschung nicht mehr benötigter Daten prüfen“
in der Liste. „Referenz“ und der Bericht ergänzen DS3. Eine eigene Anforderung
braucht die passende Fassung ihrer Quelle. Bei früheren Verweisen bleibt die
Kennung erhalten. Ein gleichnamiger heutiger Punkt oder ein privater Belegtext
darf den früheren Bezug nicht ersetzen.

[Tests der Bezeichnungen](../../../apps/ui/test/names.test.ts) vergleichen beide
Sprachen mit dem Katalog. Der [Desktop-Durchlauf](../../../apps/desktop/test/acceptance.ts)
prüft unter anderem die Suche nach Fachbegriff und Kennung, die Rückkehr zur
offenen Frage, die Auswahl vor dem Speichern und die Grenzen der Berichtsausgabe.

## Kranich

[Die Bezeichnungen der Übung](../../../apps/ui/src/app/practice-names.ts)
richten sich nach der Sprache des Versuchs. Lieferung, Unterlage, Testergebnis
und Prüfpunkt haben jeweils eigene Bezeichnungen. So führt die Kennung L1
beim Lesen zur Löschroutine der ersten Lieferung und bezeichnet im regulären
Projektüberblick weiterhin die Frage nach dem Zweck. Die Versionsangabe eines
Testergebnisses folgt dem Bericht, auch in einer späteren Prüfmappe.

Das Verzeichnis verwendet ausschließlich die im geöffneten Stand ausgegebenen
Unterlagen und deren Testergebnisse. Auflösungen bleiben beim getrennten
Vergleich. Vor der Anforderung nennt die App die Frage und die zuständige
Stelle. Erst mit der Betriebsauskunft sind ihre Verweise nachschlagbar.
Die Oberfläche hält den Rückweg zur vorherigen Unterlage im Fenster. Die
Originale, der Vergleichswert der Ausgabe und das gespeicherte Protokoll
bleiben unverändert.

[Tests der Übungstexte](../../../apps/ui/test/practice-names.test.ts) vergleichen
die Titel mit beiden Ausgaben und die Versionen mit den Zeilen der Gegenprobe.

## Wo die Texte liegen

| Paket | Deutsch | Englisch |
| --- | --- | --- |
| core (Texte und Prompts) | `packages/core/src/texts/de/` | `packages/core/src/texts/en/` |
| Meldungen des Dienstes | `apps/service/src/texts/de.ts` | `apps/service/src/texts/en.ts` |
| Oberfläche | `apps/ui/src/app/i18n/de/` | `apps/ui/src/app/i18n/en/` |
| Desktop-Menü und Dialoge | `apps/desktop/src/texts.ts` | dieselbe Datei |

Jede englische Datei ist durch ihr deutsches Gegenstück typisiert (`typeof de`). Fehlt
ein Text oder ist einer zu viel, baut es nicht.

## Eine Sprache hinzufügen

1. Leg einen Ordner `packages/core/src/texts/<id>`, `apps/ui/src/app/i18n/<id>`, eine
   Datei `apps/service/src/texts/<id>.ts` und die Sprache in `apps/desktop/src/texts.ts`
   an, jeweils typisiert durch die deutsche.
2. Füg die Kennung zu `LANGUAGES` und den eigenen Namen der Sprache zu `LANGUAGE_NAMES`
   hinzu, im Kern und in der Oberfläche.
3. Prüf die Prompts der neuen Sprache wie die deutschen: dieselben Grenzen, dieselbe
   Antwortform, dieselben Schlüssel. Die Schlüssel der Antwortform bleiben deutsch; die
   englischen Prompts sagen das ausdrücklich (`keepGermanKeys`).

## Glossar Deutsch–Englisch

Britische Schreibweise (catalogue, behaviour). Die deutschen Texte duzen, in der App wie im
Handbuch; das deutsche „du“ wird zu „you“. Prompts sprechen das Modell ebenfalls mit „du“ an.

| Deutsch | Englisch |
|---|---|
| Einsatz und Risiken | Use and risks |
| Prüfumfang | Review scope |
| Projektüberblick | Project overview |
| Erkunden | Explore |
| Prüfplan | Review plan |
| Prüfpunkt, Pflichtpunkt | Check point, mandatory point |
| Prüfpunkte | Checks |
| Entscheidung | Decision |
| Prüfbogen | Check sheet |
| Freigaberegel | Release rule |
| Befund | Finding |
| Fundstelle | Cited place |
| Urteil | Verdict |
| offen, Nachweis gefunden · Dein Urteil fehlt, erfüllt, nicht erfüllt, nicht anwendbar, Restrisiko akzeptiert | open, Evidence found · Your judgement is pending, met, not met, not applicable, residual risk accepted |
| stimmt, stimmt nicht, braucht einen Test, unerheblich | holds, does not hold, needs a test, irrelevant |
| Einsatz erlauben, Einsatz ablehnen | Allow use, Decline use |
| Einsatz erlaubt, Einsatz abgelehnt, noch nicht entschieden | Use allowed, Use declined, Not decided yet |
| Zielumgebung | Target environment |
| Lage (eingebaute) | Situation |
| Zone, Knoten, Dienst, Weg | Zone, node, service, route |
| Bedrohungsannahme; nur KI-Fehler; feindliche Quelle | Threat assumption; AI errors only; hostile source |
| Schutzbedarf normal, hoch | Protection need normal, high |
| Vorgabe, Vorgabedatei | Guidance, guidance file |
| Soll; Herkunft des Solls | Required state; origin of the requirement |
| Umfang | Scope |
| Teil; übrige Dateien | Part; remaining files |
| Fakt (von ainalyxr gelesen) | Fact |
| KI-Aussage | AI statement |
| Notiz | Note |
| Kommentar, kommentieren lassen | Comment, have it commented |
| Beleg; Beleg von außen | Evidence; outside evidence |
| gesammelt bestätigen | confirm in bulk |
| veraltet | stale |
| Widerspruch; Lücke | Contradiction; gap |
| Meldungen | Messages |
| Analyse; Aufruf | Analysis; call |
| Verbrauch; Schätzung | Consumption; estimate |
| Kontingent | Quota |
| Bericht | Report |
| freigeben (eine Stelle für einen Aufruf) | release |
| Gruppen: Vorgabe, Kontext, Makro-, Mikro-, Nanoarchitektur, Schichten und Bereichstrennung, Datenhaltung, Datentransport und Datenflüsse, Resilienz, Sicherheit, Lieferkette, Tests, Gegenrichtung, Zielumgebung | Guidance, Context, Macro, Micro, Nano architecture, Layers and separation, Data storage, Data transport and data flows, Resilience, Security, Supply chain, Tests, Reverse direction, Target environment |

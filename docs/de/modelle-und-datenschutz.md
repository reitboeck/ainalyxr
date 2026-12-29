# Was an ein Modell geht

[English](../en/models-and-privacy.md) | [Deutsch](modelle-und-datenschutz.md)

ainalyxr prüft Code mit Hilfe eines Modells. Teile des geprüften Projekts verlassen also
ainalyxr und gehen an das Modell, das du wählst. Hier steht, was geht, wann, an wen, und was
auf deinem Rechner bleibt.

## Kurzfassung

- Ohne deine Bestätigung in der App geht nichts an ein Modell.
- Vor der Bestätigung siehst du, was mitgeht, an welchen Client und welches Modell, die
  geschätzten Token, ob das in die Grenzen des Modells passt, und die feste Promptvorlage
  mit Platzhaltern für die Inhalte.
- Stellen, die nach Geheimnis aussehen, bleiben zurück, außer du gibst sie für genau diesen
  einen Aufruf frei.
- ainalyxr hält keine API-Schlüssel. Es ruft die Clients auf, die auf deinem Rechner schon
  angemeldet sind.
- Alles, was ainalyxr speichert, liegt in seinem Datenordner auf deinem Rechner,
  unverschlüsselt.

## Welche Clients

ainalyxr ruft Agenten-Clients auf, die lokal installiert sind:

| Client | Wie ainalyxr ihn erreicht | Wo das Modell läuft |
| --- | --- | --- |
| Claude Code | über den Befehl `claude` | beim Anbieter, bei dem du angemeldet bist |
| Codex | über den Befehl `codex` | beim Anbieter, bei dem du angemeldet bist |
| LM Studio | über seinen lokalen Server | auf deinem Rechner, oder wohin du LM Studio zeigen lässt |

Die Ansicht „Agenten“ zeigt je Anbieter die Installation, die ainalyxr aufruft, weitere
Installationen, die es gefunden hat und nicht aufruft, den Stand der Anmeldung und bei Codex
das Kontingent. Gefragt werden dafür nur die Clients, die ainalyxr aufruft, und nur nach
Version, Anmeldung und Modellen. Andere Installationen werden als Datei nachgeschlagen und
nie gestartet. Ein Start kann Updates installieren oder einen Server anrufen. Von der
Anmeldung bleiben nur Art, Anbieter und Tarif. Nie eine Adresse, eine Organisation oder ein
Token.

Was mit Daten passiert, die über einen Client gehen, regeln die Bedingungen des Anbieters.
Lies sie. Darf Code deinen Rechner nicht verlassen, nimm ein lokales Modell über LM Studio.

## Was je Aufruf mitgeht

| Aufruf | Was gesendet wird |
| --- | --- |
| Sichtung | Ordner, Dateinamen, Größen, Zeilenzahlen und Verbindungen sowie aufgelistete Vorgabe- und Buildtexte mit bis zu 24.000 Bytes je Datei |
| Lagebild | Quelltext im Umfang ungekürzt und die ausgewählten Vorgaben |
| Lagebild eines Teils | Quelltext dieses Teils ungekürzt und bei jedem Teil die ausgewählten Vorgaben |
| Zusammenfassung der Teile | die Lagebilder der Teile einschließlich möglicher Quelltextzitate |
| Kommentar zu einer Datei | der Quelltext dieser einen Datei, dazu ihr Pfad, was sie benutzt und wer sie benutzt, Stellen mit Wirkung nach außen und die KI-Aussagen eines vorhandenen Lagebilds dazu |
| Rückfrage zu einem Kommentar | deine Frage, betroffener Kommentar oder Ausschnitt, vorherige Rückfragen und Antworten an dieser Stelle und die ganze Datei |
| Rückfrage zu einem Befund | deine Frage, Prüfpunkt, Befund, bisheriger Austausch dazu und die genannten Dateien |
| Frage zu Prüfpunkten | Frage, Maßstab, Fakten und Aussagen des Lagebilds, bei EN und SN der Punkttext, bei UB1 bis UB3 auch angenommene Anforderungen, Vorgabe und Quelltext im Umfang oder je Dateigruppe |
| DO1 und DO2 | Dokumentation und angenommene Verhaltensanforderungen, einschließlich Zitaten, Codeauszüge möglich |
| Gegenprüfung | Befund, Maßstab und aktuelles Material der ursprünglichen Frage, ohne Prüferurteil oder frühere KI-Diskussion, Dateien laut Vorschau |
| Arbeitsanweisungen zu Widersprüchen | die Vorgabe im Wortlaut und aus dem Code nur wenige Zeilen um jede genannte Stelle; höchstens 30 Widersprüche je Aufruf |
| Markdown-Dateien einordnen | nur die Markdown-Dateien im Wurzelordner, bei langen Dateien nur der Anfang |
| Vorgabe zerlegen | nur die Vorgabedateien, die du behalten hast |

Vorgaben und Builddateien können Code oder vertrauliche Angaben enthalten.
Prüfe die Pfade und Kürzungshinweise im Dialog. Für Lagebilder und
Punktprüfungen mit Quelltext gehen bis zu 60.000 Bytes pro Vorgabedatei
mit. Die Sichtung hat eine eigene Grenze. Binärdateien bleiben draußen.

Deine Notizen, deine Urteile und deine Entscheidung gehen nie in einen Prompt.

Das Umgebungsbild bleibt lokal. Fragst du die KI zu einem Punkt aus
einem eigenen Katalog (EN) oder einer eingebauten Lage (SN), geht
der Wortlaut dieses Punkts mit. Das gilt auch
für jede ausgewählte Dateigruppe, für Rückfragen zu seinen Befunden und
für Gegenprüfungen. Prüfe den Text vor der Bestätigung. Unter
**Weitergabe einschränken** kannst du Umgebungsvorgaben für einzelne
Zugänge oder alle Empfänger sperren. Auch frühere Aussagen können
vertrauliche Auszüge enthalten.

Eine ältere Sperre für „Vorgaben“ gilt auch für Umgebungsvorgaben.
Möchtest du künftig nur die Projektvorgaben sperren, lege zuerst
eine neue Regel für **Projektvorgaben** an. Hebe dann die ältere Regel
mit Begründung auf. So bleibt der Schutz während des Wechsels bestehen.

## Den Prompt sehen

Jede Frage vor einem Aufruf verlinkt ihren Prompt. Die Ansicht „Prompts“ zeigt jeden festen
Prompt im Wortlaut, das Material als Platzhalter, gebaut von denselben Funktionen, die auch
die gesendeten Prompts bauen. Die Prompts stehen in der Sprache der App.

## Mögliche Geheimnisse

Vor einem Aufruf durchsucht ainalyxr, was gesendet würde, nach festen Mustern: Blöcke
privater Schlüssel, Schlüssel, die mit `sk-` beginnen, Token von GitHub, AWS und Slack, JWTs
und zugewiesene Passwörter oder Geheimnisse. Gibt es einen Treffer, geht nichts raus, und die
App nennt die Stellen.

Du kannst die Stellen für diesen einen Aufruf freigeben. Die Freigabe gilt nur für diesen
Aufruf, diese Stellen und diesen Empfänger. Beim nächsten Mal hält ainalyxr wieder an. Die
Antwort kann die Stellen dann wörtlich enthalten und wird unverschlüsselt gespeichert.
Ergebnis und Bericht sagen, dass trotz Treffer gesendet wurde.

Die Muster sind ein Netz. Eine Garantie sind sie nicht. Ein Geheimnis, das auf kein Muster
passt, bleibt unentdeckt. Ob ein Treffer ein echtes Geheimnis ist, beurteilst du.

## Was auf deinem Rechner bleibt

ainalyxr hält seine Daten in `~/.ainalyxr` (oder in dem Ordner, den die Umgebungsvariable
`AINALYXR_DATA` nennt):

- `settings.json`: Sprache und Farbschema;
- `quota.json`: das zuletzt gelesene Kontingent von Codex;
- `projects/<id>/`: je geprüftem Projekt die Ergebnisse, an Datei-Hashes gebunden, Notizen,
  Urteile, der Verbrauch je Aufruf in `verbrauch.json`, verworfene Antworten unter
  `verworfen/`, die Zusammenfassungen der Gruppen eines gestuften Lagebilds unter
  `zusammenfassung/`;
- `kataloge/`: die Kataloge von Zielumgebungen, die du dort hinlegst;
- Arbeitsdateien eines Clients, wo er welche braucht.

Die Daten liegen lokal unverschlüsselt vor. Das unverschlüsselte Projekt-ZIP kopiert keine Dateien aus dem geprüften
Verzeichnis. Es enthält den Projektpfad und kann Codezitate, frühere
KI-Aussagen, Notizen, Testbelege, übernommene Projektangaben und den
vollständigen Klärungsverlauf einschließlich zurückgezogener Kurztexte
enthalten. Für Sachfragen im Prüfbogen und PDF gelten engere Freigaben.
Private Urteilsentwürfe bleiben im Fenster. Prüfe vor der Weitergabe,
wer den gesamten Inhalt erhalten darf.
Löschen entfernt nach Bestätigung nur die gespeicherten Projektdaten von ainalyxr.

## Was ainalyxr nie tut

- Es schickt nie etwas von sich aus.
- Es führt nie Code des geprüften Projekts aus.
- Es schreibt nie ins geprüfte Verzeichnis.
- Es verwaltet keine eigenen Zugangsschlüssel. Prüfe das Material auch auf Geheimnisse, die die Muster nicht erkennen.
- Es telefoniert nicht nach Hause und hat keine Telemetrie.

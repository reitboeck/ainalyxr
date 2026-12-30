# Aus dem Quelltext bauen

[English](../en/build-from-source.md) | [Deutsch](aus-dem-quelltext-bauen.md)

## Was du brauchst

Die [geprüften Systeme](projektstand.md) umfassen macOS auf Apple Silicon,
Windows 11 Pro und Server 2025 auf x64 sowie Ubuntu auf x64 und ARM64. Verwende den
Quelltext mit den [Plattformkorrekturen](../../CHANGELOG.de.md).
Getestet wurden Node.js 24.15.0 und 26.8.1 mit pnpm 11.24.0.

- Die [Paketdatei](../../package.json) erlaubt Node.js 24 ab 24.15.0 oder
  Node.js ab 26.0.0. Node 25 ist ausgeschlossen. Die Versionsgrenzen sind
  weiter als die getesteten Versionen.
- Installiere [pnpm](https://pnpm.io/installation) 11.24.0. Falls du npm
  verwendest, ist `npm install --global pnpm@11.24.0` eine Möglichkeit.
  [Corepack](https://github.com/nodejs/corepack) ist optional und wird ab
  Node 25 separat installiert.
- Git für die Tests, die Xcode-Kommandozeilenwerkzeuge unter macOS und
  für die vollständige PDF-Abnahme `pdftotext` aus Poppler.
- Unter Windows muss das Testkonto symbolische Links anlegen können.
  Für die PDF-Textprüfung muss `pdftotext.exe` im Suchpfad liegen.
  Für die Desktop-Abnahme brauchst du eine grafische Sitzung. Lies unter
  Ubuntu 24.04 vorab den Hinweis zur Sandbox im Abschnitt „Die Desktop-App starten“.
- Die Installation und der erste Desktop-Start oder Paketbau können Pakete
  und die Electron-Laufzeit herunterladen. Die Tests brauchen kein Modellkonto.
  Für eigene Modellanfragen brauchst du Claude Code, die Codex-CLI oder LM Studio.

## Bauen

Verwende eine frische Kopie von **ainalyxr**. Wenn du auf GitHub unter
**Code → Download ZIP** ein Quelltextarchiv lädst, entpacke es zuerst.
Ein ZIP aus der Exportfunktion der App enthält Prüfdaten und eignet sich
nicht zum Bauen. Notiere für Rückfragen die gewählte Version und möglichst
den Commit.

Öffne ein Terminal im Ordner mit `package.json`, `pnpm-workspace.yaml`,
`pnpm-lock.yaml`, `.npmrc` und `patches/`. Führe die Befehle hier aus.
Das Verzeichnis des später geprüften Projekts bleibt davon getrennt.

```shell
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm build
```

Der Build erzeugt Kern, Dienst, Oberfläche und Desktop-Hülle. Er prüft
auch das tatsächlich eingebundene DOMPurify-Modul und die Lizenztexte
der UI-Pakete. Bei einem Fehler die Ursache prüfen und die Lockdatei
für die Wiederholung beibehalten.

## Testen

```shell
pnpm test
pnpm test:acceptance
```

Der erste Befehl prüft die Typverträge und die Tests aller Pakete. Der
zweite baut erneut und öffnet Desktop-Fenster mit eigenen Testprofilen
für Deutsch und Englisch. Die Tests verwenden einen Ersatzclient. Ohne
`pdftotext` wird nur die Erzeugung der PDFs geprüft, ihr Inhalt bleibt offen.

## Im Browser starten

```shell
pnpm start
```

Der Dienst lauscht auf `http://127.0.0.1:4310`. Öffne die Adresse in einem Browser auf
demselben Rechner. Anfragen von anderen Rechnern und unter anderen Hostnamen lehnt er ab.
Zwei Umgebungsvariablen ändern die Vorgaben:

| Variable | Vorgabe | Wirkung |
| --- | --- | --- |
| `AINALYXR_PORT` | `4310` | der Port des Dienstes |
| `AINALYXR_DATA` | `~/.ainalyxr` | der Datenordner |

Verwende für eine Probe mit getrennten Prüfdaten ein neues Terminal.

**macOS und Linux**

```shell
probe=$(mktemp -d) && AINALYXR_DATA="$probe" AINALYXR_PORT=4311 pnpm start
```

**Windows (PowerShell)**

```powershell
$probe = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $probe -ErrorAction Stop
$env:AINALYXR_DATA = $probe
$env:AINALYXR_PORT = '4311'
pnpm start
```

Öffne `http://127.0.0.1:4311`. Beende den Dienst mit `Ctrl+C`. Den Pfad zum
Probeordner zeigen `printf '%s\n' "$probe"` (macOS, Linux) oder
`Write-Output $probe` (PowerShell) im selben Terminal.
Die unverschlüsselten Prüfdaten bleiben dort erhalten. Schließe das
Terminal, damit die PowerShell-Einstellungen für diese Probe enden.

### Erster Durchgang ohne Modell

1. Öffne oben **Handbuch** und suche im Inhaltsverzeichnis **Ein Projekt öffnen**.
2. Lege außerhalb von ainalyxr einen leeren Ordner an. Speichere darin als
   `README.md` den Satz „Die Frühschicht muss nach dem Neustart die letzte Auftragsnummer sehen.“
3. Gib den vollständigen Ordnerpfad auf der Startseite ein und wähle **Öffnen**.
   Schau unter **Dateien** nach, ob du den Satz in `README.md` wiederfindest.
4. Überlege im [Einstiegsinterview](handbuch.md#einstieg-und-sachfragen),
   wer die Anforderung bestätigen kann. Du kannst hier aufhören. Für das
   Lagebild brauchst du einen eingerichteten Zugang und musst das Senden bestätigen.

Wenn die Seite nicht erreichbar ist, prüfe die Meldung im Terminal. Bei
`EADDRINUSE` ist der Port belegt. Wähle einen freien Port und passe die
Adresse an. Bei Versionsfehlern vergleiche `node --version` und
`pnpm --version` in diesem Terminal mit den Voraussetzungen.

## Die Desktop-App starten

```shell
pnpm desktop
```

Startet die Electron-Hülle aus dem Build. Sie nimmt dieselbe Logik des Dienstes wie der
Browser, öffnet aber keinen Port: Der Dienst läuft in einem eigenen Hilfsprozess neben dem
Fenster, und beide reden über die IPC von Electron.

**Ubuntu 24.04.** Die Desktop-App benötigt eine funktionierende
Electron-Sandbox. Wenn Electron beim Start einen Fehler zum
`SUID sandbox helper` meldet, kann AppArmor die nötigen
Benutzernamensräume einschränken. Lass die Systemadministration
prüfen, ob ein passendes [AppArmor-Profil für die konkrete
Programmdatei](https://documentation.ubuntu.com/release-notes/24.04/)
vertretbar ist. Bei einem Versionswechsel kann sich der Pfad ändern.
Lass die Sandbox und den systemweiten Schutz eingeschaltet.
Du kannst den lokalen Browserdienst mit `pnpm start` unabhängig
vom Electron-Fenster nutzen.

Auf dem geprüften Mac meldete Electron 44 beim Start aus dem Quelltext
und bei der Desktop-Abnahme gelegentlich `sandbox_extension_issue_file failed`
für `Electron Helper.app/Contents/Resources`. In der installierten
Entwicklungslaufzeit fehlte dieser leere Ordner. Fenster und Dienst
starteten dabei. Der lokale Paketbau legt den Ordner vor der Signatur
an. Lass die Sandbox eingeschaltet. Bei einem anderen Pfad oder wenn
das Fenster ausbleibt, prüfe die Ursache gesondert.

## Die Desktop-App packen

```shell
pnpm run package
```

Der Befehl baut erneut. Auf dem geprüften Mac liegt die App anschließend
unter `build/desktop/ainalyxr-darwin-arm64/ainalyxr.app`. Der Paketbau
prüft die ausführbare Datei, das App-Archiv und die Lizenzdateien.
Er signiert die App lokal und prüft die Signatur. Bei einem Fehler
kann ein älteres Paket auf der Platte liegen. Verwende dann keinen
vorhandenen Build als Nachweis für den aktuellen Lauf.

```shell
APP=build/desktop/ainalyxr-darwin-arm64/ainalyxr.app
test -x "$APP/Contents/MacOS/ainalyxr" && codesign --verify --deep --strict "$APP"
```

Unter `Contents/Resources/licenses/` findest du die Lizenz und Hinweise
des Projekts, die Lizenztexte der Oberfläche sowie die Hinweise zu Monaco,
DOMPurify, Electron und Chromium. Die lokale Ad-hoc-Signatur nennt
keine Identität. Installer, Notarisierung und eine Freigabe für die
Weitergabe der App stehen aus.

## Aktualisieren

Beende die App, bevor du sie ersetzt. Ein Aufruf, der noch läuft, geht beim Beenden
verloren. Ob einer läuft, zeigt der Fortschritt.

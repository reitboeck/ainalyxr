# Abhängigkeiten

[English](../../en/engineering/dependencies.md) | [Deutsch](abhaengigkeiten.md)

Die Liste ist mit Absicht kurz. ainalyxr liest nicht vertrauenswürdigen Code und soll in
verwalteten Umgebungen laufen. Jedes Paket ist Angriffsfläche und eine Lizenz, die zu
prüfen ist.

## Die beschlossene Liste

| Paket | Wo | Zweck |
| --- | --- | --- |
| Node.js | überall | Laufzeit, geprüft mit 24.15.0 und 26.8.1 auf macOS arm64, Windows x64 und Ubuntu x64 |
| pnpm 11 | überall | Workspace, festgelegt über `packageManager` |
| TypeScript | überall | Sprache |
| vitest | überall | Tests |
| esbuild | desktop | Bündeln von Main, Preload und Host |
| Angular (`@angular/*`, `rxjs`, `tslib`) | ui | Oberfläche |
| Monaco (`monaco-editor`) | ui | schreibgeschützter Viewer |
| Electron, Electron Forge, `@electron/fuses` | desktop | Hülle und Paketierung |

`packages/core` und `apps/service` haben keine Laufzeitabhängigkeiten außer einander.

## Regeln

- Versionen sind exakt (`save-exact`), Peers streng, Engines streng (`.npmrc`).
- `pnpm install --frozen-lockfile` muss die Lockfile reproduzieren.
- Build-Skripte von Abhängigkeiten sind aus, außer sie sind in `pnpm-workspace.yaml`
  mit Namen erlaubt (`allowBuilds`).
- Transitive Versionen, die festgelegt werden mussten, stehen als `overrides` in
  `pnpm-workspace.yaml`, mit dem Grund. Sie betreffen Oberfläche, Build, Tests und Paketierung.
- Eine neue Abhängigkeit braucht zuerst ein Issue und das Ja des Maintainers. Sag, was
  sie ersetzt, ihre Lizenz, ihr transitives Gewicht und warum die Standardbibliothek
  oder ein vorhandenes Paket nicht reicht.
- Ein automatisches Update wird nicht übernommen, weil seine Nummer höher ist. Es wird
  übernommen, wenn die Tests bestehen und das Änderungsprotokoll gelesen ist.

Vitest legt seinen Modulcache je Paket unter dessen `node_modules` ab.
So können die parallelen Testprozesse von Oberfläche und Kern beim
Neuaufbau des Caches nicht gleichzeitig dasselbe Verzeichnis löschen.

## Version des Codebetrachters prüfen

Monaco 0.56.0 liefert eine eingebettete Kopie von DOMPurify 3.4.8.
Ein Eintrag in der Lockdatei ändert diese Kopie nicht. Der
[Patch](../../../patches/monaco-editor@0.56.0.patch) verweist deshalb im
ES-Modul auf die separat aufgelöste Abhängigkeit. Die
[Buildprüfung](../../../apps/ui/scripts/check-viewer.mjs) wertet den
Angular-Baubericht aus. Sie verlangt, dass ausschließlich das installierte
DOMPurify-Modul Code zum Ergebnis beiträgt. Bei einem Monaco-Update den
Import und die Notwendigkeit des Patches erneut prüfen.

Vor der Freigabe `pnpm audit --json` und `pnpm audit --prod --json`
getrennt auswerten. Auch Werkzeuge zum Bauen und die Electron-Laufzeit
prüfen. Die Produktionsauswahl allein deckt beides nicht ab.

## Electron packen

Der Maintainer hat beide indirekten Änderungen für den Paketbau freigegeben.
Die Einträge in [pnpm-workspace.yaml](../../../pnpm-workspace.yaml)
beschränken sie auf die jeweiligen Werkzeuge.

- `@electron/packager` lädt als `extract-zip` den bereits von Electron
  verwendeten [Nachfolger](https://github.com/electron/extract-zip)
  `@electron-internal/extract-zip@1.0.11` (MIT). Die alte Version 2.0.1
  konnte unter Node 26.8.1 vor dem Ende der Paketierung ohne Fehlercode
  abbrechen.
- `@electron/universal` verwendet `minimatch@11.0.26` mit
  `@isaacs/nonrecursive-glob-match@1.1.13` (BlueOak-1.0.0).
  Beide neuen Einbindungen erfordern keine eigenen Laufzeitpakete der App.
  Die Dateimuster sind geprüft. Ein Universal-Paket wurde nicht gebaut.

### Header für native Module

Beim Paketieren können die Werkzeuge von Electron Forge Header aus einem
Archiv lesen. `@electron/node-gyp`, `@electron/rebuild` und `cacache` verwenden
`tar@8.2.3`. Der [Patch für node-gyp](../../../patches/electron-node-gyp@10.2.0-electron.2.patch)
übergibt den Datenstrom nach der Prüfsummenberechnung als Eingabe an
`tar.extract`. Die frühere Übergabe als beschreibbares Ziel scheitert mit
tar 8. Der [Werkzeugtest](../../../scripts/check-headers.test.ts) ersetzt
den Download durch erfundene Daten. Er prüft die Auswahl der Dateien
und die Ablehnung einer falschen Prüfsumme. Beim Wechsel von node-gyp
oder tar erneut prüfen, ob der Patch noch nötig ist.

### Testwerkzeuge

Angular Build 22.1.6 nennt Vitest 4 als optionalen Peer. Der direkte
Vitest-Aufruf des Projekts verwendet 5.0.5. `pnpm peers check` weist auf
diese Abweichung hin. Bei einem Wechsel auf den Angular-Test-Builder die
Kompatibilität neu prüfen.

## Lizenzhinweise

Der UI-Bau vergleicht die aus dem Angular-Baubericht ermittelten Pakete
mit den Lizenztexten in `3rdpartylicenses.txt`. Bei einem neuen Paket
den Herkunftsnachweis ergänzen und eingebettete Bestandteile prüfen.
Für DOMPurify kommen der Urheberhinweis aus dem verwendeten Modul und
`LICENSE-MPL` hinzu. [NOTICE](../../../NOTICE) nennt die Änderung an Monaco.

Die [Paketprüfung](../../../apps/desktop/scripts/package.cjs) legt die
Hinweise in der App außerhalb von `app.asar` ab. So bleiben sie auch beim
Kopieren des App-Bündels lesbar. Die technische Kontrolle belegt keine
abschließende Rechteprüfung für die Weitergabe einer Binärdatei.

// Stand-in for the model client in tests: reads the prompt from stdin and answers in the
// client's event lines. It records what it was started with, so a test can check that
// the service starts the client without tools and in an empty folder. For the prompts of
// the app it returns small canned answers that fit the test project in flow.test.ts.
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { setTimeout as pause } from "node:timers/promises";

const location = (file) => ({ datei: file, zeilen: "1", zitat: "class" });
const overview = (name, file) => ({
  L1: { aussage: `Teil ${name}`, fundstellen: [location(file)] }, L2: [], L3: [], L4: { aussage: "Platzhalter" },
  L5: [{ komponente: name, dateien: [file] }], L6: [], L7: { beziehungen: [], wege: [] }, L8: [],
  sicherheit: { stufe: "niedrig", grund: "Platzhalter" }, nicht_gesehen: [],
});

let prompt = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => (prompt += chunk));
process.stdin.on("end", async () => {
  const gate = process.env.AINALYXR_TEST_GATE;
  if (gate && prompt.includes("BITTE AUF UMFANG WARTEN")) {
    writeFileSync(gate + ".ready", "");
    const deadline = Date.now() + 30_000;
    while (!existsSync(gate + ".release")) {
      if (Date.now() >= deadline) throw new Error("Missing scope edit");
      await pause(40);
    }
  }
  const fail = prompt.includes("BITTE SCHEITERN");
  let result;
  if (fail) result = "Failed to authenticate";
  else if (prompt.startsWith("Prüfe genau eine KI-Aussage") || prompt.startsWith("Check exactly one AI claim")) {
    const file = /=== (.+) ===\n\s*1\| (.+)/.exec(prompt);
    const excluded = ["do-not-send-judgement", "do-not-send-evidence", "do-not-send-discussion"];
    result = JSON.stringify({
      ergebnis: "widerspruch",
      antwort: excluded.some((secret) => prompt.includes(secret)) ? "PRIVATE" : "Abgleich an der Gegenstelle.",
      fundstellen: file ? [{ datei: file[1], zeilen: "1", zitat: file[2].trim().slice(0, 30) }] : [],
      nicht_gesehen: ["Laufzeit"],
    });
    if (prompt.includes("BITTE GEGENPROBE UNVOLLSTÄNDIG")) result = '{"ergebnis":"widerspruch"}';
  }
  else if (prompt.includes("stellt eine Rückfrage zu einer Aussage") || prompt.includes("asks a follow-up question about a statement")) {
    // Answers with the question and how many earlier ones went along, citing the first line of the first file
    // and a line that does not exist; BITTE LEER in the question gives an answer without an answer.
    const question = (/# (?:Frage des Prüfers|The reviewer's question)\n\n([\s\S]*?)\n\n# (?:Dateien|Files)/.exec(prompt) ?? [])[1] ?? "";
    const earlier = (prompt.match(/^(?:Frage des Prüfers|Reviewer's question): /gm) ?? []).length;
    const file = /# (?:Dateien|Files)\n[\s\S]*?=== ([^ ]+) ===\n\s*1\| (.*)/.exec(prompt);
    result = JSON.stringify(question.includes("BITTE LEER") ? { antwort: "", fundstellen: [], nicht_gesehen: [] } : {
      antwort: `Zu „${question}“, mit ${earlier} früheren.`,
      fundstellen: file ? [{ datei: file[1], zeilen: "1", zitat: file[2].trim().slice(0, 30) }, { datei: file[1], zeilen: "9999", zitat: "erfunden" }] : [],
      nicht_gesehen: ["Laufzeit"],
    });
  }
  else if (prompt.includes("Du ordnest jede Datei unten ein.") || prompt.includes("You classify each file below.")) {
    // Every file steers as an instruction, unless it says BITTE NICHT STEUERN; BITTE FALSCHE ROLLE gives a role that does not exist.
    const parts = prompt.split(/^=== (.+) ===$/m).slice(1);
    const dateien = [];
    for (let i = 0; i + 1 < parts.length; i += 2) {
      const not = parts[i + 1].includes("BITTE NICHT STEUERN");
      dateien.push({ datei: parts[i], rolle: parts[i + 1].includes("BITTE FALSCHE ROLLE") ? "wichtig" : not ? "protokoll" : "anweisung", steuert: !not, grund: not ? "Hält fest, was geschah." : "Gibt Regeln für den Bau vor." });
    }
    result = JSON.stringify({ dateien, nicht_gesehen: [] });
  }
  else if (prompt.includes("liest du die Vorgabedateien unten und nennst die Anforderungen") || prompt.includes("you read the guidance files below and name the requirements")) {
    // Every numbered line that is a list item becomes a statement of behaviour; BITTE ERFINDEN adds one whose quote stands nowhere.
    const items = [];
    let file = "";
    for (const line of prompt.split("\n")) {
      const head = /^=== (.+) ===$/.exec(line);
      if (head) { file = head[1]; continue; }
      const m = /^\s*(\d+)\| \s*[-*] (.+)$/.exec(line);
      if (file && m) items.push({ anforderung: `Das Programm: ${m[2].trim()}`, datei: file, zeilen: m[1], zitat: m[2].trim(), art: prompt.includes("BITTE FALSCHE ART") ? "wichtig" : "verhalten", pruefrage: `Tut der Code: ${m[2].trim()}?` });
    }
    if (prompt.includes("BITTE ERFINDEN") && items[0]) items.push({ ...items[0], zitat: "Das steht nirgends." });
    result = JSON.stringify({ aussagen: items, nicht_zerlegt: ["Einleitung ohne prüfbare Aussage"] });
  }
  else if (prompt.includes("Wie kann dieser Widerspruch behoben werden?") || prompt.includes("how can this contradiction be resolved?")) {
    // The first one or two get an instruction, the others are left unhandled.
    const handled = prompt.includes("BITTE ZWEI ANWEISUNGEN") ? 2 : 1;
    const ids = [...prompt.matchAll(/^## (W\d+) \(/gm)].map((m) => m[1]);
    const cut = /# (?:Auszüge aus dem Code|Excerpts from the code)[\s\S]*?=== ([^ ]+) ===\n(?:\s*…\n)?\s*(\d+)\| (.*)/.exec(prompt);
    const shown = (prompt.includes("BITTE UNVOLLSTÄNDIG") ? ids.slice(0, -1) : ids);
    result = JSON.stringify({
      anweisungen: shown.slice(0, handled).map((id) => ({ widerspruch: id, aufgabe: "Klären Sie mit der verantwortlichen Person, welche Seite gilt.", danach_pruefen: "Den Widerspruch erneut ansehen.",
        fundstellen: cut ? [{ datei: cut[1], zeilen: cut[2], zitat: cut[3].trim().slice(0, 30) }, { datei: cut[1], zeilen: "9999", zitat: "erfunden" }] : [], unsicher: "" })),
      nicht_bearbeitet: shown.slice(handled).map((id) => ({ widerspruch: id, grund: "Liegt an der Beschreibung." })),
      nicht_gesehen: [],
    });
  }
  else if ((prompt.includes("Du siehst ein Softwareprojekt zum ersten Mal") || prompt.includes("You see a software project for the first time"))) {
    result = JSON.stringify({
      projekt: "Ein Testprojekt.",
      bereiche: [...(prompt.includes("BITTE WERKZEUG") ? [
        { pfad: "werkzeuge", art: "Daten", senden: false, grund: "Werkzeuge" },
        { pfad: "werkzeuge/ghidra_1/Ghidra/Debug", art: "eigener Code", senden: true, grund: "Quelltext" },
      ] : []), { pfad: "src", art: "eigener Code", senden: true, grund: "Quelltext" }, { pfad: "data", art: "Daten", senden: false, grund: "Daten" }],
      endungen: [".java"],
      // Four parts when the project has the folders for them (the summary in stages needs more than two).
      teile: [{ name: "A", pfade: ["src/a"], inhalt: "Teil A" }, { name: "B", pfade: ["src/b"], inhalt: "Teil B" },
        ...(prompt.includes("- src/d:") ? [{ name: "C", pfade: ["src/c"], inhalt: "Teil C" }, { name: "D", pfade: ["src/d"], inhalt: "Teil D" }] : [])],
      hinweise: ["Platzhalter"],
      nicht_gesehen: ["Inhalte der Quelldateien"],
      // The source of the test project carries this marker; the first look must not see it.
      sawSource: prompt.includes("GEHEIMER-QUELLTEXT"),
    });
    if (prompt.includes("BITTE FALSCHER PLAN")) result = result.replace('"senden":true', '"senden":"ja"');
  } else if ((prompt.includes("wurde in Teilen beschrieben") || prompt.includes("was described in parts"))) {
    result = JSON.stringify({ ...overview("Ganzes", "src/a/A.java"), L1: { aussage: "Zusammenfassung", fundstellen: [location("src/a/A.java"), { datei: "src/b/B.java", zeilen: "1", zitat: "erfunden" }] } });
  } else if ((prompt.includes("Du beschreibst ein Softwareprojekt") || prompt.includes("You describe a software project"))) {
    const file = /=== (src\/[ab]\/[AB]\.java) ===/.exec(prompt)?.[1] ?? "src/a/A.java";
    result = JSON.stringify(overview(file.includes("/a/") ? "A" : "B", file));
    // The claim of a test: "oben" may use "unten", not the other way round.
    if (prompt.includes("BITTE SCHICHTEN")) result = JSON.stringify({ ...JSON.parse(result), L4: { aussage: "Zwei Schichten.", muster: "Schichten",
      schichten: [{ name: "oben", pfade: ["src/a"], darf_benutzen: ["unten"] }, { name: "unten", pfade: ["src/b"], darf_benutzen: [] }] } });
    if (prompt.includes("BITTE LEER")) result = "{}";
    if (prompt.includes("BITTE HALB")) result = JSON.stringify({ ...JSON.parse(result), L8: null });
    if (prompt.includes("BITTE ABSCHNEIDEN")) result = result.slice(0, -20);
  } else if ((prompt.includes("Du arbeitest einem Prüfer zu") || prompt.includes("You assist a reviewer"))) {
    // Every point asked gets "nein"; the first one "ja" with a finding at the first line of the first code file.
    const ids = [...prompt.matchAll(/^## ([A-Z]{2}\d+): /gm)].map((m) => m[1]);
    const file = /# (?:Code|Dokumentation|Documentation)\n[\s\S]*?=== ([^ ]+) ===\n\s*1\| (.*)/.exec(prompt);
    result = JSON.stringify({ punkte: ids.map((id, i) => i === 0
      ? { punkt: id, abweichung: "ja", begruendung: "Platzhalter.", befunde: [{ aussage: "Eine Abweichung.", einstieg: "Aufruf", weg: "Abgleich", schutz: "Kein Filter erkennbar", wirkung: "Doppelte Ausgabe", annahmen: "Bei Wiederholung", fundstellen: [{ datei: file?.[1] ?? "x", zeilen: "1", zitat: (file?.[2] ?? "").slice(0, 40) }] }], nicht_gesehen: [] }
      : { punkt: id, abweichung: "nein", begruendung: "Nichts gefunden.", befunde: [], nicht_gesehen: ["Laufzeit"] }).slice(0, prompt.includes("BITTE UNVOLLSTÄNDIG") ? 1 : undefined) });
  } else if ((prompt.includes("Du kommentierst eine Quelldatei") || prompt.includes("You comment a source file"))) {
    if (prompt.includes("requests.get(url)")) {
      result = JSON.stringify({
        datei: {
          zweck: "Holt den Bestand.", rolle: "Abruf", kernpunkte: [],
          hinsehen: [
            { zeile: 2, zitat: "requests.get(url)", worauf: "Die Adresse kommt ungeprüft von außen." },
            { zeile: 1, zitat: "steht hier nicht", worauf: "Ohne geprüfte Stelle." },
          ],
        },
        abschnitte: [{ zeilen: "1-2", zitat: "import requests", erklaerung: "Holt den Bestand über HTTP." }],
        nicht_gesehen: [],
      });
    } else result = prompt.includes("BITTE LEER") ? JSON.stringify({ datei: { zweck: "Platzhalter" }, abschnitte: [{ zeilen: "1", zitat: "steht hier nicht", erklaerung: "x" }] })
      : JSON.stringify({ datei: { zweck: "Platzhalter" }, abschnitte: [{ zeilen: "1", zitat: "class", erklaerung: "Eine Klasse." }] });
  } else {
    result = JSON.stringify({ args: process.argv.slice(2), folder: readdirSync(process.cwd()), promptLength: prompt.length });
  }
  if (prompt.includes("BITTE TESTKONFLIKT") && result.startsWith('{"L1"')) {
    const overviewAnswer = JSON.parse(result);
    overviewAnswer.vorgabe_widersprueche = [{ aussage: "BITTE TESTKONFLIKT", fundstellen: [{ datei: "README.md", zeilen: "1", zitat: "Lager" }] }];
    result = JSON.stringify(overviewAnswer);
  }
  const line = (value) => process.stdout.write(`${JSON.stringify(value)}\n`);
  const event = (value) => line({ type: "stream_event", event: value });
  line({ type: "system", subtype: "init" });
  event({ type: "message_start", message: {} });
  // Something other than the result: a test can check that only the result counts.
  event({ type: "content_block_delta", delta: { type: "text_delta", text: '{"L1": "NUR ZWISCHENSTAND' } });
  if (prompt.includes("BITTE KONTINGENT")) line({ type: "rate_limit_event", rate_limit_info: { status: fail ? "rejected" : "allowed", unifiedWindows: { seven_day: { utilization: fail ? 1 : 0.42, resetsAt: 1796423381 } } } });
  setTimeout(() => line({ type: "result", is_error: fail, result, duration_ms: 1000, modelUsage: { "stand-in": {} }, usage: { input_tokens: 5, output_tokens: 3 } }),
    prompt.includes("BITTE LANGSAM") ? 1500 : 0);
});

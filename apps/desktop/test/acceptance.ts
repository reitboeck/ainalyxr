/** Opt-in test of the built Angular page, IPC, service host, persistence and printed report. */
import { channels } from "../src/contract.js";
import { readJournal, updateJournal } from "../../service/dist/review-store.js";
import { POINT_IDS, sourceOf } from "../../../packages/core/dist/review.js";
import { reviewEntry } from "../../../packages/core/dist/review-history.js";
import type { SupportChange } from "../../../packages/core/dist/review-support.js";
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync, unlinkSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { app, dialog, type BrowserWindow } from "electron";

const lang = process.argv.at(-1);
assert(lang === "de" || lang === "en");
const say = (de: string, en: string) => lang === "de" ? de : en;
const firstReview = process.argv.at(-2) === "first-review";
const home = join(__dirname, process.argv.at(-2) === "origin" ? "origin-" + lang : firstReview ? "first-" + lang : lang);
const root = join(home, "lager");
const catalogue = join(home, "data/kataloge/lager.json");
const source = join(root, "src/a/A.java");
const readme = join(root, "README.md");
const original = "class A {}\n";
const guidance = "# Lager BITTE TESTKONFLIKT BITTE ZWEI ANWEISUNGEN\n- Der Bestand wird täglich abgeglichen.\n";
const pdf = join(home, "report.pdf");
assert.equal(process.env["AINALYXR_DATA"], join(home, "data"));
assert.equal(process.env["AINALYXR_CLIENT_ARGS"], JSON.stringify([resolve("../service/test/stand-in.mjs")]));
assert.equal(app.commandLine.getSwitchValue("user-data-dir"), join(home, "profile"));

function rules(changed: boolean) {
  writeFileSync(catalogue, JSON.stringify({
    ainalyxr_katalog: 1, name: "Lager", fassung: changed ? 2 : 1, betreiber: "Team", beschreibung: "Inventur",
    pflicht: [], punkte: [
      { id: "EN1", text: "Zugriffe begrenzen", pflicht: true, regel: { verboten: changed ? "Schreiben" : "Netz" } },
      { id: "EN2", text: "Pakete auswählen", pflicht: true, regel: { erlaubte_pakete: ["lager"] } },
    ],
  }));
}
for (const dir of ["src/a", "src/b", "data"]) mkdirSync(join(root, dir), { recursive: true });
writeFileSync(source, original);
writeFileSync(join(root, "src/b/B.java"), "class B {}\n");
writeFileSync(join(root, "data/X.java"), "class Daten {}\n");
writeFileSync(readme, guidance);
rules(false);
async function exercise(win: BrowserWindow) {
  const page = win.webContents;
  // Only test-defined selectors and fixture values enter the renderer.
  const read = <A extends unknown[], R>(fn: (...args: A) => R, ...args: A): Promise<R> =>
    page.executeJavaScript(`(${fn.toString()})(...${JSON.stringify(args)})`);
  async function until(label: string, check: () => Promise<boolean>, timeout = 12_000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      if (await check()) return;
      await pause(60);
    }
    throw new Error("Timed out: " + label);
  }
  const visible = (selector: string, text = "") => until(selector + " " + text, () => read((s, t) =>
    Array.from(document.querySelectorAll<HTMLElement>(s)).some(e => e.getClientRects().length > 0 && e.innerText.includes(t)), selector, text));
  const click = async (selector: string, text = "", index = 0) => {
    await until(selector + " " + text, () => read((s, t, i) => {
      const button = Array.from(document.querySelectorAll<HTMLElement>(s)).filter(e =>
        e.getClientRects().length && (!t || e.innerText.trim() === t || e.title === t))[i];
      if (!button || button.matches(":disabled")) return false;
      button.click();
      return true;
    }, selector, text, index));
    await pause(65);
  };
  const input = async (selector: string, value: string) => {
    await visible(selector);
    await read((s, v) => {
      const field = document.querySelector<HTMLInputElement>(s)!;
      field.value = v;
      field.dispatchEvent(new Event("input", { bubbles: true }));
    }, selector, value);
  };
  const choose = async (selector: string, value: string) => {
    await input("av-interview " + selector, value);
    await read(s => document.querySelector(s)!.dispatchEvent(new Event("change", { bubbles: true })), "av-interview " + selector);
  };
  const adopt = async () => {
    await click("av-interview button.preview");
    await click("av-interview button.save");
    await visible("av-interview [role=status]");
  };
  const step = (index: number) => click("nav.steps button", "", index);
  const close = () => click("header .close");
  const open = async () => { await click(".opening button:first-of-type"); await visible("nav.steps"); };
  const send = async (selector: string, text = "") => {
    await click(selector, text);
    await click(".dialog button.primary", say("Anfrage senden", "Send request"));
  };
  const point = async (id: string) => { await click(`av-review .row[data-point="${id}"]`); await visible(`av-review h1[data-point="${id}"]`); await visible("av-review .box.you"); };
  const met = async () => { await click("av-review .box.you .verdicts button"); await visible(".box.you .state.erfuellt"); };
  const back = () => click("av-review .crumbs a");
  const fix = async () => {
    await visible("av-classification .confirm input");
    for (let i = 0; i < 30; i++) {
      const selector = "av-classification .confirm input:enabled:not(:checked)";
      if (!(await read(s => !!document.querySelector(s), selector))) break;
      const before = await read(() => document.querySelectorAll("av-classification .q.ok").length);
      await click(selector);
      await until("row confirmed", () => read(n => document.querySelectorAll("av-classification .q.ok").length > n, before));
    }
    await click(".next button", say("Prüfplan festlegen", "Confirm review plan"));
    await visible("nav.steps button.done:nth-of-type(5)");
  };
  const print = async (words: string[], absent: string[] = []) => {
    await click("header button", say("Bericht …", "Report …"));
    await click(".dialog button.primary");
    await savedReport();
    try {
      // In tables a wrapped cell can be interleaved with the following
      // columns. Check both reading order and page layout.
      const content = ["-nopgbrk", "-layout"].map((mode) =>
        execFileSync("pdftotext", [mode, pdf, "-"], { encoding: "utf8" })
          .replace(/[\u2010\u00ad]\s*/g, "").replace(/\s+/g, " "));
      for (const text of words) assert(content.some((s) => s.includes(text)), "PDF missing " + text);
      for (const text of absent) assert(content.every((s) => !s.includes(text)), "Unexpected in PDF: " + text);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT" || process.env.AINALYXR_REQUIRE_PDF_TEXT === "1") throw e;
      console.warn("pdftotext unavailable, checked only PDF creation.");
    }
    await click(".dialog button:not(.primary)", say("Schließen", "Close"));
    writeFileSync(pdf, "");
  };
  const acceptGuidance = async () => {
    await send("av-split button", say("KI einordnen lassen …", "Have an AI classify …"));
    await click("av-split button", say("Einordnung der KI für die offene Datei übernehmen", "Take over the AI's classification for the open file"));
    await send("av-split button", say("KI fragen …", "Ask an AI …"));
    await click("av-split .gtoggle");
    await click("av-split button, av-split a", say("die Verhaltensaussage hier tragend", "the behaviour statement here load-bearing"));
    await click("av-split button", say("Vorgabe annehmen", "Accept the guidance"));
    await met();
  };
  if (process.argv.at(-2) === "origin") return checkOrigins();
  // Compare the actual rendered images to the two PNGs used in the READMEs.
  const wordmark = async (container: string, dark: boolean) => {
    const file = dark ? "logo-dark.png" : "logo.png";
    const expected = readFileSync(resolve("../../docs/branding", file)).toString("base64");
    const selector = container + " av-logo img";
    await visible(selector);
    const image = await read(async s => {
      const img = document.querySelector<HTMLImageElement>(s)!;
      await img.decode();
      return { src: img.currentSrc, alt: img.alt, width: img.width, height: img.height };
    }, selector);
    assert.equal(image.alt, "ainalyxr");
    assert(image.src === "data:image/png;base64," + expected, "Unexpected wordmark in " + container);
    assert(image.height > 0 && image.width > image.height * 2, "Wordmark clipped in " + container);
  };
  await visible(".opening button");
  await wordmark(".empty", false);
  page.send(channels.menu, "about");
  await wordmark(".dialog.about", false);
  await click(".dialog.about button");
  if (!firstReview) {
    // Stay in dark mode through PDF export. The cover must still use the light-background PNG.
    page.send(channels.menu, "settings");
    const mode = ".dialog.settings select[aria-label]";
    await visible(mode);
    await read(s => {
      const select = document.querySelector<HTMLSelectElement>(s)!;
      select.value = "dunkel";
      select.dispatchEvent(new Event("change"));
    }, mode);
    await until("dark theme", () => read(() => document.documentElement.dataset.mode === "dunkel"));
    await click(".dialog.settings .buttons button");
    await wordmark(".empty", true);
    page.send(channels.menu, "about");
    await wordmark(".dialog.about", true);
    await click(".dialog.about button");
  }
  if (firstReview) {
    // Defer the answer until a later release. The markers must stay with K1.
    const practice = "av-practice ";
    const tools = practice + ".tools ";
    const tab = (de:string,en:string) => click(practice+"nav button",say(de,en));
    const checkpoints = () => tab("Prüfstände","Checkpoints");
    const saveState = async (stage:string) => {
      await checkpoints();
      await input(tools+"input",stage+" baseline");
      // The old entry already matches on a second save with the same name.
      const saved = () => read((s, name) => Array.from(document.querySelectorAll<HTMLElement>(s))
        .filter(el => el.innerText.includes(name)).length, tools+".item button", stage+" baseline");
      const before = await saved();
      await click(tools+"button",say("Prüfstand festhalten","Save checkpoint"));
      await until("new checkpoint in history", async () => await saved() === before + 1);
      if (stage==="K1") return;
      await input(tools+"textarea","Only this release");
      await click(tools+"button",say("Durchgang begründet beenden","End review with reason"));
      await visible(practice+"header",say("Beendet","Ended"));
      await checkpoints();
    };
    // Send keyboard events to the isolated, hidden test window only.
    const press = async (keyCode:string) => {
      page.sendInputEvent({type:"keyDown",keyCode});
      if (keyCode==="Enter") page.sendInputEvent({type:"char",keyCode:"\r"});
      page.sendInputEvent({type:"keyUp",keyCode});
      await pause(65);
    };
    const focusControl = async (selector:string) => {
      await visible(selector);
      assert(await read(s => {
        const node = document.querySelector<HTMLElement>(s)!;
        if (node.tabIndex < 0) return false;
        node.focus();
        return document.activeElement===node;
      },selector),selector);
    };
    const magnify = async () => {
      win.setSize(800,500);
      page.setZoomFactor(2);
      await until("200% zoom", () => read(() => innerWidth<=400));
    };
    const restoreWindow = async () => {
      page.setZoomFactor(1);
      win.setSize(width!,height!);
      await until("original size", () => read(() => innerWidth>400));
    };
    const [width,height] = win.getSize();
    const first = say("Die Kundenfrage prüfen","Investigate the customer’s question");
    const update = say("Die Korrektur überprüfen","Check the update");
    const replies = say("Kundendienst und Technik antworten","Reply to customer service and engineering");
    const counter = say("Freiwillige Gegenprobe mit einer neuen Prüfmappe","Optional cross-check with a separate set of documents");
    const advance = (title:string) => click(tools+"button",say("Folgeprüfung starten","Start follow-up")+" · "+title);
    const directory = practice+".directory ";
    const lookup = () => click(directory+"summary");
    const content = (selector:string) => read(s => document.querySelector<HTMLElement>(s)!.innerText,selector);
    await focusControl("header.top button");
    await press("Enter");
    await visible(practice+".welcome h1");
    assert.doesNotMatch(await content(practice+".welcome"),/\b(K[123]|X)\b/);
    await click(practice+".welcome button.primary");
    await visible(practice+"header",first);
    await magnify();
    assert(await read(() => Array.from(document.querySelectorAll("av-practice nav button"))
      .every(b => b.scrollWidth<=b.clientWidth+1)),"overlapping practice tabs");
    await focusControl(directory+"summary");
    await press("Enter");
    await visible(directory+"button");
    await press("Escape");
    await until("return from the index", () => read(() =>
      document.activeElement?.matches("av-practice .directory:not([open]) summary")===true));
    await restoreWindow();
    await visible(tools+"[data-request='02']");
    const direct = say("Direkte Kontrolle nach dem Löschlauf","Direct check after cleanup");
    assert(!(await content(tools.trim())).includes(direct));
    await lookup();
    assert.doesNotMatch(await content(directory.trim()),/N1a|N1b|N2-|F1/);
    await click(directory+"button",say("L1 Daten löschen · erste Version","L1 Delete data · initial version"));
    await visible(practice+".readers","src/cleanup.ts");
    await click(practice+".return");
    await visible(practice+".readers","R-17");
    await tab("Prüfplan","Review plan");
    await visible(tools+"label",say("Bleiben Daten nach dem Beenden des Programms gespeichert?","Does the program retain data after it stops?"));
    await click(practice+".picker button",say("Bericht zu den ersten beiden Tests lesen","Read the report on the first two tests"));
    await visible(practice+".readers","G1-H");
    await tab("Prüfen","Review");
    await click(tools+"input[type=radio]");
    await input(tools+"textarea","G1 alone");
    await focusControl(tools+"textarea");
    await press("Escape");
    await until("discard defaults to cancel",()=>read(() =>
      document.activeElement?.matches("av-practice .confirm button:first-of-type")===true));
    await press("Escape");
    await until("draft keeps focus",()=>read(() =>
      document.activeElement?.matches("av-practice .tools textarea")===true));
    await tab("Hilfe","Help");
    await click(tools+"button",say("← Zurück zur Arbeit","← Return to work"));
    await visible(tools+"textarea");
    assert.equal(await read(s => document.querySelector<HTMLTextAreaElement>(s)!.value, tools+"textarea"),"G1 alone");
    await click(tools+"button.primary");
    await visible(tools+".item",say("noch nicht ausreichend belegt","not yet supported"));
    await saveState("K1");
    await saveState("K1");
    assert.equal(new Set(await read(s => Array.from(document.querySelectorAll<HTMLElement>(s),
      el=>el.innerText),tools+".item")).size,4,"duplicate names need distinct checkpoints");
    // A later request belongs to the live review only.
    await tab("Nachfragen","Enquiries");
    win.setSize(800,500);
    await click(tools+"[data-request='02'] button");
    await visible(practice+".readers","N1a");
    await until("readable report at minimum window size", () => read(s =>
      window.innerWidth<=800 && document.querySelector(s)!.clientHeight >= 150, practice+".readers article"));
    win.setSize(width!,height!);
    await lookup();
    await visible(directory+"button",direct);
    assert(!(await content(directory.trim())).includes("O3"));
    await lookup();
    await click(tools+"[data-request='b1'] button");
    await visible(practice+".readers","B1.1");
    await lookup();
    await visible(directory+"button","O3");
    await lookup();
    await checkpoints();
    await advance(update);
    await visible(practice+"header","R-23");
    await tab("Umfang und Vorgaben","Scope and requirements");
    await click(tools+"fieldset input[type=checkbox]");
    await click(tools+"fieldset button.primary");
    await until("custom source",()=>read(s=>!!document.querySelector(s),tools+'option[value="AGENTS.md 01"]'));
    await read(s=>{
      const select = document.querySelector<HTMLSelectElement>(s)!;
      select.value = "AGENTS.md 01";
      select.dispatchEvent(new Event("change",{bubbles:true}));
    },tools+"select");
    const requirement = "ReviewOrderHistory".repeat(12);
    await input(tools+"textarea",requirement);
    await click(tools+"fieldset ~ button",say("Übernehmen","Adopt"));
    await visible(tools+"p",requirement);
    await magnify();
    await tab("Übungsbogen","Worksheet");
    await visible(tools+"p",requirement);
    assert(await read(s=>{
      const sheet = document.querySelector(s)!;
      return sheet.clientWidth>0 && sheet.scrollWidth<=sheet.clientWidth+1;
    },tools.trim()),"long requirement should wrap");
    await restoreWindow();
    await checkpoints();
    await click(tools+".item button",first+" · K1 baseline · #2");
    await visible(practice+"header","R-17");
    await lookup();
    assert(!(await content(directory.trim())).includes(direct));
    assert(!(await content(directory.trim())).includes("O3"));
    await lookup();
    await tab("Hilfe","Help");
    await click(tools+"button",say("Auflösung zur ersten Prüfung","Worked answer for the first review"));
    await visible(practice+".worked","N1a");
    await click(practice+"header button",say("Prüfstand · nur lesen · Zum Arbeitsstand","Checkpoint · read only · Back to current work"));
    await visible(practice+"header","R-23");
    await saveState("K2");
    await advance(replies);
    await visible(practice+"header","R-31");
    await tab("Testbelege","Test evidence");
    const older = say("Gleichzeitige Verarbeitung auf zwei Instanzen","Concurrent processing on two instances")+" · R-23";
    await visible(tools+"button",older);
    await saveState("K3");
    await click(tools+"button",say("Gegenprobe als eigenen Versuch starten","Start cross-check as a separate attempt"));
    await visible(practice+"header",counter+" · R-31");
    await visible(practice+".readers","N2-Parallel");
    assert(!await read(s => document.querySelector<HTMLElement>(s)!.innerText.includes("N3-P"),practice+".readers"));
    assert.equal(await read(s => document.querySelectorAll(s).length,practice+"nav button"),5);
    await visible(tools+"button",older);
    await lookup();
    assert.doesNotMatch(await content(directory.trim()),/N3-P/);
    await click(directory+"button","N2-Parallel "+older);
    await visible(practice+".readers","N2-Parallel");
    const foreign = tools+"[data-test='N2-Parallel']";
    await visible(foreign,older);
    assert.equal(await read(s => document.querySelectorAll(s+" .warn").length,foreign),0);
    await read(s => {
      const field = document.querySelector<HTMLSelectElement>(s+" select")!;
      field.value = "fail";
      field.dispatchEvent(new Event("change",{bubbles:true}));
    },foreign);
    await input(foreign+" textarea","Check version");
    await click(foreign+" button",say("Übernehmen","Adopt"));
    await visible(foreign+" .warn",say("Anderer Stand","Different release"));
    await tab("Hilfe","Help");
    await click(tools+"button",say("Auflösung zur unabhängigen Übergabe","Worked answer for the separate handover"));
    await visible(practice+".worked","R-23");
    await click(practice+"header button",say("Versuche","Attempts"));
    await visible(practice+".welcome .item",counter);
    await visible(practice+".welcome .item",replies);
    await click(practice+"header button",say("Zurück zur App","Return to app"));
    await until("practice closed", () => read(() => !document.querySelector("av-practice")));
    assert(await read(() => document.activeElement===document.querySelector("header.top button")));
    console.log(lang,"Kranich K1–K3, late help, independent X and return to app passed");
    // A standalone first visit. Only the local client double sees this fictional material.
    writeFileSync(source, 'class A { void close(int order) throws java.io.IOException { B.record(order); } }\n');
    writeFileSync(join(root, "src/b/B.java"), 'class B { static void record(int order) throws java.io.IOException { java.nio.file.Files.writeString(java.nio.file.Path.of("closed.log"), "" + order); } }\n');
    writeFileSync(readme, "# Werkstatt\n- Der letzte abgeschlossene Auftrag bleibt lokal gespeichert.\n");
    writeFileSync(join(root, "pom.xml"), "<project>\n" + "<!-- sample -->\n".repeat(1550) + "</project>");
    await open();
    await visible(".support-offer button");
    await magnify();
    await until("workspace stays usable at 200%",()=>read(() => {
      const area = document.querySelector(".work .content")!;
      return area.clientHeight>=150 && area.clientWidth>=260;
    }));
    const directoryRow = ".tree .row.dir";
    await focusControl(".tree .row[tabindex='0']");
    await press("End");
    assert(await read(() => document.activeElement?.matches(".tree .row:last-child")));
    await press("Home");
    assert(await read(() => document.activeElement?.matches(".tree .row:first-child")));
    await until("first folder",async () => {
      if (await read(s => document.activeElement?.matches(s)===true,directoryRow)) return true;
      await press("Down");
      return false;
    });
    assert.equal(await read(() => document.querySelectorAll(".tree .row[tabindex='0']").length),1);
    const expanded = () => read(s=>document.querySelector(s)?.getAttribute("aria-expanded"),directoryRow);
    const state = await expanded();
    await press("Enter");
    assert.notEqual(await expanded(),state);
    await press("Enter");
    assert.equal(await expanded(),state);
    await restoreWindow();
    await click(".support-offer button");
    for (const [field, text] of [["use", "Werkstatt, lokaler Arbeitsplatz"], ["data", "Auftragsnummer"],
      ["damage", "Ein vergessener Abschluss verursacht Doppelarbeit"], ["owner", "Werkstattleitung"]] as const) {
      await input("av-interview textarea[name=" + field + "]", text);
      if (field==="use") {
        await focusControl("av-interview textarea[name=use]");
        await read(() => {
          const original = window.confirm;
          window.confirm = () => { window.confirm = original; return false; };
        });
        await press("Escape");
        assert.equal(await read(() => document.querySelector<HTMLTextAreaElement>(
          "av-interview dialog[open] textarea[name=use]")?.value),text);
      }
      await click("av-interview article:has(textarea[name=" + field + "]) button");
      await input("av-interview input[name=origin]", "Auftrag");
      await choose("select[name=certainty]", "known");
      await adopt();
    }
    await magnify();
    await click("av-interview button.new");
    await focusControl("av-interview textarea[name=text]");
    await until("question field clear of footer",()=>read(()=>{
      const field = document.activeElement!;
      const box = field.getBoundingClientRect();
      return document.elementFromPoint(box.x+box.width/2, box.y+box.height/2)===field;
    }));
    await restoreWindow();
    await input("av-interview textarea[name=text]", "Bleibt PRIVATE_S5 nach dem Schließen gespeichert?");
    await input("av-interview input[name=occasion]", "Protokoll ohne Datenbank");
    await input("av-interview input[name=expertise]", "Betrieb");
    await input("av-interview input[name=expected]", "Lebensdauer der Datei");
    await choose("select.target", "classification/S5");
    await choose("select.importance", "yes");
    await adopt();
    await click("av-interview button.restrict");
    await choose("select[name=provider]", "all");
    await choose("select[name=which]", "selected");
    await click('av-interview input[name=materials][value=build]');
    await choose("select[name=state]", "unknown");
    await input("av-interview textarea[name=reason]", "Inhalt der Builddatei klären");
    await adopt();
    await click("av-interview button.leave");
    await visible(".support-offer.warning", say("Dauerhafte Speicherung", "Persistent storage"));
    await step(1);
    await click("input[name=av-env]");
    await click("input[name=av-threat]");
    await click("av-frame .go");
    const bar = () => read(() => document.querySelector<HTMLElement>(".next")!.innerText);
    assert((await bar()).includes(say("Builddateien", "build file")));
    await click(".next button.primary");
    await visible(".dialog li", say("Projektvorgaben · README.md · vollständig", "Project guidance · README.md · complete"));
    await visible(".dialog li", say("Builddateien · pom.xml · gekürzt", "Build files · pom.xml · truncated"));
    await visible(".dialog li", "Anthropic");
    await visible(".dialog p.warn", say("Builddateien", "Build files"));
    await click(".dialog p.warn button");
    await click("av-interview article.warn button");
    await input("av-interview textarea[name=reason]", "Erfundene Beispieldatei geprüft und freigegeben");
    await adopt();
    await click("av-interview button.leave");
    await click(".next button.primary");
    await visible(".dialog li", "pom.xml");
    assert.equal(await read(() => document.querySelectorAll(".dialog p.warn button").length), 0);
    await click(".dialog button.primary", say("Anfrage senden", "Send request"));
    await visible("nav.steps button.done:nth-of-type(3)");
    await click(".next button.primary");
    await visible(".dialog li", say("Vorgaben je Aufruf · README.md · vollständig", "Guidance per call · README.md · complete"));
    await click(".dialog button.primary", say("Anfrage senden", "Send request"));
    await visible(".next button.primary", say("Teile zusammenfassen", "Summarise the parts"));
    await send(".next button.primary");
    await visible("nav.steps button.done:nth-of-type(4)");
    await step(3);
    await visible("av-overview #sec-L1 h2",say("Was macht das Produkt?","What does the product do?"));
    await click(".next button.primary");
    const row = 'av-classification .q:has([data-step="S5"])';
    await visible(row + " .confirm input:disabled:not(:checked)");
    await visible(row, say("Bleiben Daten nach dem Beenden", "Does the program retain data"));
    await visible(row, say("Geheimnisse", "secrets"));
    assert(await read(s => !/\b(S5|DS3)\b/.test(document.querySelector<HTMLElement>(s)!.innerText), row));
    await click(row + " [data-step=S5] > summary");
    await visible(row, say("Löschung", "deletion"));
    await click("av-classification button", "normal");
    // Open the question immediately after a local change, before the service has replied.
    await read(name => {
      Array.from(document.querySelectorAll<HTMLButtonElement>("av-classification button")).find(b => b.innerText.trim() === name)!.click();
      document.querySelector<HTMLButtonElement>(".support-offer.warning button")!.click();
    }, say("nicht bekannt", "not known"));
    await visible("av-interview .question button.clarify", say("gespeichert", "retain data"));
    await until("focus on S5", () => read(() => document.activeElement?.classList.contains("clarify") === true));
    await click("av-interview .question button.clarify");
    await choose("select[name=status]", "resolved");
    await choose("select[name=scope]", "external");
    await input("av-interview textarea[name=reason]", "Die lokale Datei überdauert den Neustart.");
    await input("av-interview input[name=source]", "Betrieb");
    await adopt();
    await click("av-interview button.leave");
    await fix();
    await visible(".next", say("fehlen noch 5 Pflichtpunkte", "lacks 5 mandatory points"));
    await visible(".next", say("Dauerhafte Speicherung", "Persistent storage"));
    await click(".next button.primary");
    await visible("av-review h1[data-point=GD0]");
    await acceptGuidance();
    await focusControl("av-review .crumbs a");
    await press("Enter");
    await visible("av-review .row[data-point=DS3]");
    await focusControl("av-review .row[data-point=DS3]");
    await press("Enter");
    await visible("av-review h1[data-point=DS3]");
    await click("av-point-help .understand");
    await visible("#help-understand");
    await click("av-point-help .learn");
    await visible("#help-learn .evidence");
    assert.equal(await read(() => document.querySelector("#help-learn .solution")?.hasAttribute("open")), false);
    await click("#help-learn .solution summary");
    await visible("#help-learn .solution p");
    await click("av-point-help .apply");
    await visible("#help-apply .evidence");
    await click("#help-apply details:first-of-type summary");
    await input("#help-apply input", "B.java");
    await click("#help-apply .files button", "src/b/B.java");
    await visible("av-point-help dialog .monaco-editor");
    await click("av-point-help dialog .bar button");
    await visible("av-review h1[data-point=DS3]");
    await visible(".box.you .verdicts button:first-of-type:disabled");
    await focusControl("av-review .crumbs a");
    await press("Space");
    await visible("av-review .row[data-point=DS3]");
    for (const id of ["GD1", "SN1", "SN2", "UB2"]) {
      await point(id);
      await met();
      await back();
    }
    await point("TE3");
    await visible(".next", say("fehlt noch ein Pflichtpunkt", "lacks one mandatory point"));
    await visible(".next", say("Dauerhafte Speicherung", "Persistent storage"));
    await visible(".box.you .verdicts button:first-of-type:disabled");
    const help = ".box.you av-verdict-help ";
    const drafts = join(home, "data/projects");
    const journal = join(drafts, readdirSync(drafts).find((name) => /^[0-9a-f]{16}$/.test(name))!);
    const beforeHelp = (await readJournal(journal)).entries.length;
    await click(help + ".help-toggle");
    await click(help + "section button", "", 1);
    await input(help + ".public", "NO_COVERAGE");
    await visible(help + ".preview:disabled");
    await input(help + ".public", "");
    await click(help + "section button", "", 2);
    await input(help + ".private", "PRIVATE_VERDICT");
    await input(help + ".public", "  REVIEWED   WRITE  ");
    await click(help + ".preview");
    await visible(help + "blockquote", "REVIEWED WRITE");
    assert.equal((await readJournal(journal)).entries.length, beforeHelp);
    await click("av-review .tests .manage");
    await click("av-test-editor .new-report");
    await input("av-test-editor [name=source]", "PRIVATE_LAB");
    await input("av-test-editor [name=state]", "Werkstatt A");
    await adopt();
    await click("av-test-editor .attach");
    await input("av-test-editor [name=area]", "Schreibschutz beim Abschließen");
    await input("av-test-editor [name=result]", "Fehlermeldung fehlt bei Schreibschutz");
    await input("av-test-editor [name=limits]", "Nur Einzelplatz");
    await choose("select[name=scope]", "all");
    await click("av-test-editor [name=matched]");
    await choose("select[name=outcome]", "failed");
    await choose("select[name=sufficient]", "no");
    await adopt();
    await visible("av-test-editor article", "Fehlermeldung fehlt");
    await click("av-interview button.leave");
    await visible(".box.you .verdicts button:first-of-type:disabled");
    await visible(help + ".preview:disabled");
    await click(help + ".recheck");
    await click(help + ".preview");
    // Another writer advances the real journal after the preview has been displayed.
    const revision = (await readJournal(journal)).entries.length;
    const support: SupportChange = { kind: "statement", id: "other", version: 1, subject: "use",
      origin: "fixture", text: "other window", certainty: "known" };
    await updateJournal(journal, { project: basename(journal), revision, basis: "fixture", operation: "other-window" },
      { support }, async ({ current }, at, next) => ({
        current, entry: reviewEntry(current, current, "support", next, at), support,
      }));
    await click(help + ".adopt");
    await visible(help + ".recheck");
    assert.equal((await readJournal(journal)).entries.length, revision + 1);
    assert.equal(await read(s => document.querySelector<HTMLTextAreaElement>(s)!.value, help + ".public"), "  REVIEWED   WRITE  ");
    await click(help + ".recheck");
    await click(help + ".preview");
    await click(help + ".adopt");
    await visible(".box.you .state.nicht");
    await back();
    await point("TE3");
    await click(help + ".help-toggle");
    await click(help + "section button", "", 2);
    assert.equal(await read(s => document.querySelector<HTMLTextAreaElement>(s)!.value, help + ".private"), "PRIVATE_VERDICT");
    await input(help + ".private", "");
    const stored = JSON.stringify(await readJournal(journal));
    assert(stored.includes("REVIEWED WRITE") && !stored.includes("PRIVATE_VERDICT") && !stored.includes("NO_COVERAGE"));
    await visible(".next", say("alle Tests bestanden", "all tests passed"));
    await click(".tabs .tab");
    await visible("av-status .what .id", say("Dauerhafte Speicherung", "Persistent storage"));
    await step(6);
    await visible("av-closing .warn", say("Dauerhafte Speicherung", "Persistent storage"));
    await click("av-closing .check summary");
    await visible("av-closing .check", say("Dauerhafte Speicherung", "Persistent storage"));
    await visible("av-closing .check", say("alle Tests bestanden", "all tests passed"));
    await visible("av-closing .decide button:first-child:disabled");
    await visible("av-closing .decide button:nth-child(2):enabled");
    await visible(".next button.primary", say("Dauerhafte Speicherung", "Persistent storage"));
    await click(".next button.primary");
    await until("reconfirm S5", () => read(() => document.activeElement?.classList.contains("reconfirm") === true));
    await click("av-interview .question button.reconfirm");
    await adopt();
    await click("av-interview button.leave");
    assert(!(await bar()).includes(say("Dauerhafte Speicherung", "Persistent storage")));
    await visible("av-closing .warn", say("alle Tests bestanden", "all tests passed"));
    await visible("av-closing .decide button:first-child:disabled");
    await click("av-closing av-verdict-help .help-toggle");
    await click("av-closing av-verdict-help section button", "", 1);
    await input("av-closing av-verdict-help .public", "TE3: Lauf fehlgeschlagen.");
    await click("av-closing av-verdict-help .preview");
    await click("av-closing av-verdict-help .adopt");
    await visible("av-closing .you", "Lauf fehlgeschlagen.");
    await print(["Lauf fehlgeschlagen.", "DS3", "TE3", "REVIEWED WRITE"], ["PRIVATE_S5", "PRIVATE_LAB", "Fehlermeldung fehlt", "PRIVATE_VERDICT", "NO_COVERAGE"]);
    await close();
    await open();
    await step(6);
    await visible("av-closing .you", "Lauf fehlgeschlagen.");
    console.log(lang, "first review with S5, external evidence, negative decision, report and reopening passed");
    writeFileSync(join(home, "passed"), "ok");
    return;
  }
  async function savedReport() {
    // Wait for the renderer to acknowledge the completed write, including the actual destination.
    await until("PDF save confirmation", async () => {
      const note = await read(() => document.querySelector(".dialog .note[role=status]")?.textContent);
      if (!note) return false;
      assert(note.includes(pdf), "PDF save failed: " + note);
      return true;
    }, 45_000);
    assert(readFileSync(pdf).subarray(-20).includes("%%EOF"), "Incomplete PDF after save confirmation");
  }
  const book = () => click("header.top button", say("Handbuch", "Handbook"));
  // The hidden test window never takes OS focus. Dispatch native browser keys to its page.
  const keys = async (key: "Enter" | "Escape") => {
    const code = key === "Enter" ? 13 : 27;
    page.debugger.attach();
    try {
      for (const type of ["keyDown", "keyUp"]) {
        await page.debugger.sendCommand("Input.dispatchKeyEvent", {
          type, key, code: key, windowsVirtualKeyCode: code, ...(key === "Enter" && type === "keyDown" ? { text: "\r" } : {}),
        });
      }
    } finally { page.debugger.detach(); }
  };
  await book();
  await click("av-handbook nav details[data-group=DS] summary");
  await click("av-handbook nav button[data-topic=DS1]");
  await visible("av-handbook av-lesson h3[data-topic=DS1]", say("Ablagen", "storage locations"));
  await click("av-handbook .lesson > button");
  // Back restores focus on the next animation frame, which can be delayed in a hidden window.
  await until("Back should focus the visible topic", () => read(() => {
    const topic = document.querySelector<HTMLElement>("av-handbook nav details[data-group=DS][open] button[data-topic=DS1]");
    return !!topic && topic === document.activeElement && topic.getClientRects().length > 0 &&
      !document.querySelector("av-handbook .lesson");
  }));
  await input("av-handbook nav input", "S5");
  await click("av-handbook nav button[data-step=S5]");
  await visible("av-handbook av-step-help p", say("Löschung", "deletion"));
  assert.equal(await read(() => document.querySelector("av-handbook .solution")?.hasAttribute("open")), false);
  await click("av-handbook av-step-help .solution summary");
  await visible("av-handbook av-step-help .solution p");
  await input("av-handbook nav input", "no_such_heading_997");
  await visible("av-handbook nav [role=status]");
  await input("av-handbook nav input", say("Mikroarchitektur", "Micro architecture"));
  await visible("av-handbook nav button[data-topic=MI3]", say("Schnittstellen", "interface"));
  await input("av-handbook nav input", say("Löschung nicht mehr benötigter Daten prüfen", "Check deletion of data no longer needed"));
  await visible("av-handbook nav button[data-topic=DS3]");
  await input("av-handbook nav input", "ds3 " + say("Löschung", "deletion"));
  await visible("av-handbook nav button[data-topic=DS3]", say("Löschung", "deletion"));
  assert.equal(await read(() => document.querySelectorAll("av-handbook nav button[data-topic]").length), 1);
  await input("av-handbook nav input", "");
  for (const id of [...POINT_IDS, "GD", "EN"]) {
    await input("av-handbook nav input", id);
    await click(`av-handbook nav button[data-topic="${id}"]`);
    await visible(`av-handbook av-lesson h3[data-topic="${id}"]`);
    const hint = await read(() => document.querySelector("av-lesson .evidence")?.textContent);
    if (sourceOf(id) === "T") assert(hint?.includes(say("externe Testergebnisse", "external test results")), id);
    else if (id.startsWith("SC")) assert(hint?.includes(say("Entwicklung, Build", "development, build")), id);
    else assert.equal(hint, undefined, id);
    assert.equal(await read(() => document.querySelector("av-lesson details.solution")?.hasAttribute("open")), false);
    await click("av-lesson details.solution summary");
    await visible("av-lesson details.solution p");
  }
  await click("dialog.handbook .buttons button");
  console.log(lang, "handbook lookup, workshop topics, fixed and dynamic guidance and separate solutions without a project passed");
  await open();
  const projects = join(home, "data/projects");
  const project = join(projects, readdirSync(projects).find((name) => /^[0-9a-f]{16}$/.test(name))!);
  const saved = await read((id: string) => (window as Window & typeof globalThis & {
    ainalyxr: { saveExport(id: string): Promise<{ ok: boolean; data?: { path: string } }> };
  }).ainalyxr.saveExport(id), basename(project));
  assert(saved.ok);
  assert.equal(saved.data?.path, archive);
  assert.equal(readFileSync(archive).readUInt32LE(0), 0x04034b50);
  console.log(lang, "project ZIP through the sandboxed desktop bridge passed");
  const noteFile = join(project, "notes.json");
  await click("button.cell", say("Notizen: 0", "Notes: 0"));
  await click(".notes-list av-notes button.add");
  await input(".notes-list textarea", "Original");
  await click(".notes-list button.primary");
  await visible(".notes-list .text", "Original");
  await click(".notes-list .head a", say("ändern", "change"));
  await input(".notes-list textarea", "Local draft");
  // A second writer changes the content in the same timestamp interval.
  const newer = JSON.parse(readFileSync(noteFile, "utf8"));
  newer.notes[0].text = "Concurrent edit";
  writeFileSync(noteFile, JSON.stringify(newer));
  await click(".notes-list button.primary");
  await visible(".notes-list [role=alert]", say("Die Notiz", "The note"));
  assert.equal(await read(() => document.querySelector<HTMLTextAreaElement>(".notes-list textarea")?.value), "Local draft");
  assert.deepEqual(JSON.parse(readFileSync(noteFile, "utf8")), newer);
  await click(".dialog .buttons button", say("Schließen", "Close"));
  console.log(lang, "conflicting note preserved the draft and the concurrent edit passed");
  await click(".tabs .tab");
  await input("#state-name", "Vor der Einstufung");
  await click("av-status .capture button");
  await visible("av-status .past li", "Vor der Einstufung");
  await visible("av-status .past li", say("Prüfplan fehlt", "Review plan missing"));
  await click(".tabs .tab", "", 1);
  await click("input[name=av-env]", "", 6);
  await click("input[name=av-cat]");
  await click("input[name=av-threat]");
  await step(2);
  await send(".next button", say("Vorschlag zur Aufteilung anfragen …", "Request a proposed split …"));
  await visible("nav.steps button.done:nth-of-type(3)");
  await visible(".start.plan", "Inhalte der Quelldateien");
  await click(".tree .key", "a");
  await click(".tree .key", "A.java");
  await send(".next button", say("A.java kommentieren lassen", "Have A.java commented"));
  if (await read(() => document.querySelector(".stripe.right button:nth-child(2)")?.getAttribute("aria-pressed") === "false")) await click(".stripe.right button:nth-child(2)");
  await visible("av-about", "Platzhalter");
  const askComment = async (question: string) => {
    await input("av-about av-followups textarea", question);
    await send("av-about av-followups .askbox button.primary");
    await visible("av-about av-followups .item:not(.old) .a", question);
  };
  await askComment("A1?");
  await send(".next button", say("Projektüberblicke für 2 Teile erstellen", "Make the overviews of 2 parts"));
  await send(".next button", say("Teile zusammenfassen", "Summarise the parts"));
  await visible("nav.steps button.done:nth-of-type(4)");
  await visible("av-about .warn", say("Der Kommentar ist veraltet", "The comment is stale"));
  await send(".next button", say("Kommentar zu A.java erneuern", "Renew the comment on A.java"));
  await visible("av-about", "Platzhalter");
  await visible("av-about av-followups .item.old .a", "A1?");
  await askComment("A2?");
  await visible("av-about av-followups .item:not(.old) .a", "mit 0 früheren");
  console.log(lang, "changed claims in an open file and renewal passed");
  console.log(lang, "follow-up confirmation and separate history after comment renewal passed");
  await click(".btabs .btab", "", 2);
  await send(".bottom a.act", say("Arbeitsanweisungen von einer KI schreiben lassen …", "Have an AI write work instructions …"));
  await visible(".bottom .fixes .fix .mini");
  await click(".bottom av-mark a.act");
  await input(".bottom av-mark input", "Nur im Testbetrieb");
  await click(".bottom av-mark .why button");
  await visible(".bottom .fix.old", "Nur im Testbetrieb");
  assert.equal(await read(() => document.querySelectorAll(".bottom .fix.old button").length), 0);
  await visible(".bottom .fix:not(.old) button");
  await print(["Nur im Testbetrieb", say("Frühere KI-Aussagen", "Earlier AI statements")]);
  await click(".bottom .btabs .x");
  console.log(lang, "work instruction, later mark, independent copy eligibility and PDF passed");
  await step(4);
  await visible("av-follow", say("nicht anwendbar", "not applicable"));
  await visible("av-follow", say("entscheidende Fragen", "decisive questions"));
  const s5 = "av-classification av-step-help details[data-step=S5]";
  const checked = () => read(() => document.querySelectorAll("av-classification .confirm input:checked").length);
  const previously = await checked();
  await click(s5 + " > summary");
  await click(s5 + " .learn > summary");
  await click(s5 + " .solution > summary");
  await visible(s5 + " .solution p");
  await click(s5 + " > summary");
  assert.equal(await checked(), previously);
  await click("av-classification button", "normal");
  await click("av-classification button", say("nicht bekannt", "not known"));
  await fix();
  await step(5);
  await point("MI3");
  await click("av-review av-notes button.add");
  await input("av-review av-notes textarea", "Draft MI3");
  await click("av-point-help .understand");
  await visible("#help-understand", say("Schnittstellen", "Interfaces"));
  await click("av-point-help .learn");
  await click("#help-learn .solution summary");
  await click("av-point-help .apply");
  await click("#help-apply .claims summary");
  await visible("#help-apply .claims .sources", say("Bausteine", "Components"));
  await click("#help-apply details:first-of-type summary");
  await input("#help-apply input", "A.java");
  const fileButton = "#help-apply .files button";
  await visible(fileButton, "src/a/A.java");
  await read(s => document.querySelector<HTMLElement>(s)!.focus(), fileButton);
  await keys("Enter");
  await visible("av-point-help dialog[open]");
  await visible("av-point-help dialog .monaco-editor, av-point-help dialog [role=alert]");
  assert.equal(await read(() => document.querySelector("av-point-help dialog [role=alert]")?.textContent), undefined);
  writeFileSync(source, "// changed\n" + original);
  try {
    await keys("Escape");
    await until("focus back at the file", () => read(s => !!document.activeElement?.matches(s), fileButton));
    await visible("#help-apply [role=alert]", "src/a/A.java");
    await click(fileButton);
    await visible("av-point-help dialog [role=alert]", "A.java");
    assert.equal(await read(() => !!document.querySelector("av-point-help av-file-view")), false);
    await click("av-point-help dialog .bar button");
  } finally { writeFileSync(source, original); }
  await click("av-point-help .learn");
  await visible("#help-learn .solution p");
  await book();
  await click("av-handbook nav details[data-group=MI] summary");
  await click("av-handbook nav button[data-topic=MI3]");
  await click("av-handbook .lesson button", say("Am Prüfpunkt anwenden", "Apply at the check point"));
  await visible("#help-apply");
  assert.equal(await read(() => document.querySelector<HTMLTextAreaElement>("av-review av-notes textarea")?.value), "Draft MI3");
  assert(!readFileSync(noteFile, "utf8").includes("Draft MI3"));
  await back();
  console.log(lang, "keyboard return, changed file and unsaved review draft passed");
  await point("GD0");
  await acceptGuidance();
  // The guidance note changed when GD0 was decided. Get a fresh basis for the
  // subsequent independent source, catalogue and guidance changes.
  await step(2);
  await visible(".start.plan .warn");
  await send(".start.plan button", say("Neuen Vorschlag anfragen …", "Request a new proposal …"));
  await visible("nav.steps button.done:nth-of-type(3)");
  await step(5);
  for (const id of ["EN1", "EN2", "TE3", "MI2", "MA1", "GD1", "UB2"]) {
    await point(id);
    if (id === "EN1") {
      await click("header .open-interview");
      await click("av-interview button.restrict");
      await choose("select[name=provider]", "all");
      await choose("select[name=which]", "selected");
      await click("av-interview input[name=materials][value=environment]");
      await choose("select[name=state]", "denied");
      await input("av-interview textarea[name=reason]", "LOCALRULE");
      await adopt();
      await click("av-interview button.leave");
      await click("av-review .ask button");
      await visible(".send-dialog .environment-question", "Zugriffe begrenzen");
      assert.equal(await read(() => document.querySelectorAll(".send-dialog .environment-question").length), 1);
      await visible(".send-dialog .warn", say("Umgebungsvorgaben", "Environment requirements"));
      assert(await read(() => document.querySelector(".send-dialog .buttons .primary")!.matches(":disabled")));
      await click(".send-dialog .buttons button", say("Abbrechen", "Cancel"));
      await click("header .open-interview");
      await click("av-interview article.warn button");
      await input("av-interview textarea[name=reason]", "Confirmed release");
      await adopt();
      await click("av-interview button.leave");
      await click("av-review .ask button");
      await visible(".send-dialog .environment-question", "Zugriffe begrenzen");
      assert(await read(() => document.querySelector(".send-dialog .buttons .primary")!.matches(":enabled")));
      await click(".send-dialog .buttons button", say("Abbrechen", "Cancel"));
    }
    if (id === "GD1" || id === "EN2") {
      await book();
      await input("av-handbook nav input", id.toLowerCase());
      await click(`av-handbook nav button[data-topic="${id.slice(0, 2)}"]`);
      await click("av-handbook .lesson button", say("Am Prüfpunkt anwenden", "Apply at the check point"));
      await visible("#help-apply", id);
      await visible(`av-review h1[data-point="${id}"]`);
      await click("av-point-help .learn");
      assert.equal(await read(() => document.querySelector("av-point-help .solution")?.hasAttribute("open")), false);
      await click("av-point-help .learn");
    }
    if (id === "UB2") {
      await click("av-point-help .apply");
      await click("#help-apply .guidance summary");
      await visible("#help-apply .guidance .sources", "GD1");
    }
    if (id === "TE3") {
      await click("av-point-help .apply");
      await visible("#help-apply .evidence", say("externe Testergebnisse", "external test results"));
      await click("av-point-help .apply");
      await input("av-review .why input", "Protokoll A");
      await click("av-review .why button");
      await visible("av-review p", "Protokoll A");
      assert(await read(() => document.querySelector("av-review .box.you .verdicts button")!.matches(":disabled")));
      await click("av-review .tests .manage");
      await click("av-test-editor .new-report");
      await input("av-test-editor [name=source]", "PRIVATELAB");
      await input("av-test-editor [name=state]", "PRIVATEBUILD");
      await adopt();
      await click("av-test-editor .attach");
      await input("av-test-editor [name=area]", "PRIVATESCOPE");
      await input("av-test-editor [name=result]", "PRIVATERESULT");
      await input("av-test-editor [name=limits]", "PRIVATELIMITS");
      await choose("select[name=scope]", "all");
      await click("av-test-editor [name=matched]");
      await choose("select[name=outcome]", "passed");
      await choose("select[name=sufficient]", "yes");
      await adopt();
      await visible("av-test-editor article", "PRIVATERESULT");
      await click("av-interview button.leave");
      assert(await read(() => document.querySelector("av-review .box.you .verdicts button")!.matches(":disabled")));
      await click("av-review .tests .coverage");
    }
    await met();
    await back();
  }
  const warning = say("Nach dem letzten Urteil hat die KI eine Abweichung gemeldet.", "The AI reported a deviation after the last verdict.");
  await point("MA1");
  await send("av-review .ask button");
  await visible("av-review .warn", warning);
  await visible("av-review av-finding-detail", say("Schutzmaßnahmen", "Safeguards"));
  await visible("av-review .finding .stations", say("Bearbeitung", "Handling"));
  await click("av-review .finding button.challenge");
  await visible(".dialog", "A.java");
  assert.equal(await read(() => document.querySelectorAll("av-review av-challenge").length), 0);
  await click(".dialog button.primary", say("Anfrage senden", "Send request"));
  await visible("av-review av-challenge", say("KI-Widerspruch", "AI contradiction"));
  await visible("av-review av-challenge button", say("Stelle öffnen", "Open place"));
  await visible("av-review av-challenge", say("Zitat an den genannten Zeilen geprüft", "Quote checked at the cited lines"));
  await visible(".box.you .state.erfuellt:not(.old)");
  await step(6);
  await visible("av-closing .ok", say("Deine Entscheidung steht noch aus", "Your decision is pending"));
  await visible("av-closing .decide button:nth-child(2)", say("Einsatz ablehnen", "Decline use"));
  await click("av-closing .decide button:first-child", say("Einsatz erlauben", "Allow use"));
  await visible("av-closing .decide button.primary:disabled", say("Entscheidung mit Begründung speichern", "Save decision with reason"));
  await input("av-closing textarea", "Inventur freigegeben");
  await click("av-closing .decide button.primary");
  await visible("av-closing .you", "Inventur freigegeben");
  const coverage = say("Alle erforderlichen Fälle sind abgedeckt", "All required cases are covered");
  await visible("av-closing av-test-status", coverage);
  await print([warning, "Inventur freigegeben", "Protokoll A", "Abgleich an der Gegenstelle.", coverage],
    ["PRIVATELAB", "PRIVATEBUILD", "PRIVATESCOPE", "PRIVATERESULT", "PRIVATELIMITS"]);
  console.log(lang, "structured test, explicit coverage, check sheet and private evidence omitted from PDF passed");
  await click("av-closing .you .decide button");
  await click("av-closing .decide button", "", 1);
  await input("av-closing textarea", "Offene Inventur");
  await click("av-closing .decide button.primary");
  await visible("av-closing .you", "Offene Inventur");
  await print([warning, "Inhalte der Quelldateien", "Protokoll A", "Offene Inventur", "EN1", "EN2", "README.md"]);
  console.log(lang, "triage, parts, classification, guidance, verdicts, deviation, closing and PDF passed");
  await close();
  await open();
  await click(".tabs .tab");
  await visible("av-status .past li", "Vor der Einstufung");
  assert.equal(await read(() => document.querySelectorAll("av-status .past li").length), 3);
  await click("av-status .past li button", "", 0);
  await visible("av-status .past > ol li", "MA1");
  await click("av-status .past li button", "", 2);
  await visible("av-status .past", say("keine Befunde aufgezeichnet", "No findings recorded"));
  await read(() => {
    const target = document.querySelector<HTMLSelectElement>("av-comparison .target")!;
    target.selectedIndex = 2;
    target.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await click("av-comparison .compare");
  await visible("av-comparison .ends", say("Einsatz", "Use"));
  const heading = () => read(() => document.querySelector("av-comparison .ends > div b")?.textContent);
  const oldHeading = await heading();
  await click("av-comparison button.swap");
  await until("swapped decisions", async () => { const current = await heading(); return !!current && current !== oldHeading; });
  assert.equal(await read(() => document.querySelectorAll("av-status .past > div ol li").length), 3);
  console.log(lang, "manual state, both closing decisions and historical cutoff passed");
  await step(6);
  await visible("av-closing .you", "Offene Inventur");
  await step(5);
  await point("TE3");
  await visible(".box.you .state.erfuellt:not(.old)");
  await click("av-review button", say("entfernen", "remove"));
  await visible(".box.you .state.erfuellt.old");
  await step(6);
  await visible("av-closing .you .look", say("Liegt ein Testergebnis für diesen Stand vor? (TE3)", "Is there a test result for this state? (TE3)"));
  await print([warning, "TE3", say("veraltet", "stale"), "Offene Inventur"], ["Protokoll A"]);
  console.log(lang, "reopen and removal of external evidence passed");
  await close();
  await open();
  await click(".tabs .tab");
  await click("av-cycles .begin");
  await visible("av-cycles .active");
  await click("av-cycles .manual summary");
  await input("av-cycles .manual input", "MA1");
  await input("av-cycles .manual label:nth-of-type(2) input", "Nur Sichtprüfung");
  await click("av-cycles .manual button");
  await visible("av-cycles article", say("Nicht wiedergefunden", "Not found again"));
  await close();
  await open();
  await click(".tabs .tab");
  await visible("av-cycles .active");
  await click("av-cycles .end summary");
  await input("av-cycles .end input", "Weitere Unterlagen fehlen");
  await click("av-cycles .end button");
  await visible("av-cycles .begin");
  await click("av-cycles .log summary");
  await visible("av-cycles .log article", "Weitere Unterlagen fehlen");
  console.log(lang, "follow-up, manual check, reopen and end without decision passed");
  await close();
  rules(true);
  await open();
  await step(4);
  await fix();
  await step(5);
  await visible("nav.steps button.done:nth-of-type(3)");
  await point("EN1");
  await visible(".box.you .state.erfuellt.old");
  await back();
  await point("EN2");
  await visible(".box.you .state.erfuellt:not(.old)");
  await back();
  await point("MA1");
  await click("av-review .finding .verdicts button", say("stimmt nicht", "does not hold"));
  await visible("av-review .finding .you button:disabled", say("Urteil speichern", "Save judgement"));
  await input("av-review .finding .you textarea", "Gegenstelle im Abgleich");
  await click("av-review .finding .you button", say("Urteil speichern", "Save judgement"));
  await visible("av-review .finding p", "Gegenstelle im Abgleich");
  const reasonEditor = "av-review .finding av-verdict-help ";
  await click(reasonEditor + ".help-toggle");
  await click(reasonEditor + "section button", "", 2);
  await input(reasonEditor + ".public", "Gegenstelle im Abgleich erneut geprüft");
  await click(reasonEditor + ".preview");
  await click(reasonEditor + ".adopt");
  await visible("av-review .finding p", "Gegenstelle im Abgleich erneut geprüft");
  await print(["Gegenstelle im Abgleich erneut geprüft", "Abgleich an der Gegenstelle."]);
  await close();
  console.log(lang, "catalogue rule and unchanged neighbour passed");
  writeFileSync(source, "class A { int n; }\n");
  await open();
  await visible("nav.steps button.stale:nth-of-type(3)");
  await visible("nav.steps button.stale:nth-of-type(4)");
  await step(5);
  await click(".tabs .tab");
  const compare = "av-comparison ";
  await click(compare + ".compare");
  await visible(compare + ".summary", say("Geändert", "Changed"));
  await click(compare + "button.files");
  await click(compare + "button.path", "src/a/A.java");
  await visible("av-file-diff .fallback", say("Dateivergleich", "File comparison"));
  const other = join(home, "previous");
  mkdirSync(join(other, "src/a"), { recursive: true });
  writeFileSync(join(other, "src/a/A.java"), original);
  await input("av-file-diff input", other);
  await click("av-file-diff .load");
  await visible("av-lines .original .view-lines", "class");
  await visible("av-lines .modified .view-lines", "int");
  await until("read-only Monaco diff", () => read(() =>
    document.querySelectorAll("av-lines .monaco-diff-editor .monaco-editor").length >= 2 &&
    !document.querySelector("av-lines textarea:not([readonly]), av-lines [contenteditable=true], av-lines a[href]")));
  await click("av-file-diff .dismiss");
  await click(compare + "button.points");
  await visible(compare + "article", "MI2");
  await step(5);
  console.log(lang, "file-only comparison and verified read-only Monaco diff passed");
  // MA1 was judged before its answer. The later answer goes stale independently.
  await point("MA1");
  await visible("av-review p.past.look", "A.java");
  await visible(".box.you .state.erfuellt:not(.old)");
  await back();
  await point("MI2");
  await visible(".box.you .state.erfuellt.old");
  await step(2);
  await visible(".start.plan .warn", say("Sichtungsplan", "triage plan"));
  await click("nav.left button", say("Umfang", "Scope"));
  await click("label.check .key", "src/");
  const apply = () => click("aside .pending button", say("Umfang wie geplant setzen", "Set the scope as planned"));
  await apply();
  await click(".dialog button", say("Abbrechen", "Cancel"));
  await apply();
  await click(".dialog button", say("Umfang trotzdem übernehmen", "Apply scope anyway"));
  await until("scope restored", () => read(() => !document.querySelector("aside .pending button")));
  await visible("nav.steps button.stale:nth-of-type(3)");
  console.log(lang, "cancel and explicitly apply stale scope passed");
  await close();
  writeFileSync(source, original);
  const candidate = join(root, "NEU.md");
  writeFileSync(candidate, "# Verlauf\n");
  await open();
  await step(5);
  await point("GD0");
  await visible(".box.you .state.erfuellt.old");
  const undecided = say("NEU.md ist noch nicht als Vorgabe eingeordnet", "NEU.md has not been classified as guidance or excluded yet");
  await visible("av-split .warn", undecided);
  await print([undecided, "GD1"]);
  console.log(lang, "new root Markdown file, stale GD0 verdict and PDF passed");
  await close();
  unlinkSync(candidate);
  writeFileSync(readme, guidance.replace("täglich", "laufend"));
  await open();
  await visible("nav.steps button.stale:nth-of-type(3)");
  await visible("nav.steps button.stale:nth-of-type(4)");
  await step(5);
  await point("GD0");
  await visible(".box.you .state.erfuellt.old");
  await click(".tabs .tab");
  await click("av-comparison .compare");
  await visible("av-comparison .summary", say("Vorgabedateien", "Guidance files"));
  await click("av-comparison .sections .standard");
  await visible("av-comparison .rows", "README.md");
  await step(5);
  await print([say("Der Sichtungsplan ist veraltet", "The triage plan is stale"), "README.md"]);
  console.log(lang, "source and guidance changes passed");
  await close();

  // Simulate the persisted format before decision 93, using only the disposable
  // results of this test. Never write a comparison value on behalf of an old call.
  writeFileSync(readme, guidance);
  const comments = join(project, "files");
  for (const file of [join(project, "plan.json"), join(comments, readdirSync(comments)[0]!)]) {
    const old = JSON.parse(readFileSync(file, "utf8"));
    delete old.context;
    delete old.excerpts;
    writeFileSync(file, JSON.stringify(old));
  }
  await open();
  await visible("nav.steps button.stale:nth-of-type(3)", say("ungeprüft", "unverified"));
  await step(0);
  await click(".tree .key", "a");
  await click(".tree .key", "A.java");
  if (!(await read(() => !!document.querySelector("av-about")))) await click("nav.right button:nth-of-type(2)");
  await visible("av-about .warn", say("Der Kommentar ist ungeprüft", "The comment is unverified"));
  await print([say("Der Sichtungsplan ist ungeprüft", "The triage plan is unverified"), say("Dateiliste unbekannt", "file list unknown")]);
  await send(".next button", say("Kommentar zu A.java erneuern", "Renew the comment on A.java"));
  await visible("av-about", "Platzhalter");
  console.log(lang, "legacy plan, PDF and comment renewal after closing passed");
  await click(".tabs .tab");
  await click("av-cycles .begin");
  await click("av-cycles article button", say("Zum Prüfpunkt", "Go to point"));
  await click("av-review .finding .verdicts button", say("stimmt", "holds"));
  await visible("av-review .box.you .state.nicht");
  await click(".tabs .tab");
  await click("av-cycles .repair summary");
  await input("av-cycles .repair input", "Aktuelle Stelle geprüft");
  await input("av-cycles .repair input[list]", "src/a/A.java");
  await click("av-cycles .repair button", say("Behebung bestätigen", "Confirm fix"));
  await visible("av-cycles article", say("Behebung bestätigt", "Fix confirmed"));
  await click("av-cycles article button", say("Zum Prüfpunkt", "Go to point"));
  await visible("av-review .box.you .state.offen");
  await visible("av-review .finding", say("Behebung bestätigt", "Fix confirmed"));
  await met();
  console.log(lang, "fix confirmed with a current place and fresh individual point verdict passed");
  await step(6);
  await visible("av-closing av-cycle-report .stats", say("Frühere Befunde", "Earlier findings"));
  const cycleCounts = () => read(() => Array.from(document.querySelectorAll("av-cycle-report .stats b"), (e) => e.textContent).join(","));
  assert.equal(await cycleCounts(), "1,0,0,1");
  await click("av-closing av-cycle-report .results summary");
  await visible("av-closing av-cycle-report .entry", "Aktuelle Stelle geprüft");
  await print([say("Ergebnis der Folgeprüfung", "Follow-up review result"), "Aktuelle Stelle geprüft",
    say("Geprüfte Stelle", "Checked place")], ["Protokoll A", "Nur Sichtprüfung"]);
  await click(".tabs .tab");
  await read(() => {
    const pick = document.querySelector<HTMLSelectElement>("av-status av-cycle-select select")!;
    pick.selectedIndex = 1;
    pick.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await visible("av-status av-cycle-report", "Weitere Unterlagen fehlen");
  await visible("av-status av-cycles .active");
  assert.equal(await cycleCounts(), "1,0,0,1");
  await click("av-status av-cycle-report .results summary");
  await visible("av-status av-cycle-report .entry", "Nur Sichtprüfung");
  await step(6);
  await visible("av-closing av-cycle-report", "Weitere Unterlagen fehlen");
  assert.equal(await cycleCounts(), "1,0,0,1");
  await print([say("Nicht wiedergefunden", "Not found again"), "Nur Sichtprüfung", "Weitere Unterlagen fehlen",
    say("Frühere Antwort weiter gültig", "Previous answer still valid")], ["Protokoll A", "Aktuelle Stelle geprüft"]);
  console.log(lang, "live and selected frozen cycle in status, check sheet and PDF passed");
  await close();
  writeFileSync(readme, guidance + "BITTE AUF UMFANG WARTEN\n");
  writeFileSync(join(root, "data/pom.xml"), "Omitted build text");
  mkdirSync(join(root, "src/tools"));
  writeFileSync(join(root, "src/tools/package.json"), '{"name":"rea-agents"}');
  writeFileSync(join(root, "src/tools/Tool.java"), "class Tool {}\n");
  await open();
  await step(2);
  await click(".start.plan button", say("Neuen Vorschlag anfragen …", "Request a new proposal …"));
  await visible(".dialog", "data/pom.xml");
  await click(".dialog button.primary", say("Anfrage senden", "Send request"));
  const gate = join(home, "triage");
  await until("stand-in received the triage request", async () => existsSync(gate + ".ready"));
  const scopeEdit = () => JSON.parse(readFileSync(join(project, "project.json"), "utf8")).scopeEdit;
  const previous = scopeEdit();
  if (!await read(() => !!document.querySelector("aside label.check"))) await click("nav.left button", say("Umfang", "Scope"));
  await click("label.check .key", "src/");
  await until("manual scope edit saved", async () => scopeEdit() !== previous);
  writeFileSync(gate + ".release", "");
  await visible(".start.plan .warn", say("Du hast den Umfang", "You changed the scope"));
  await click(".start.plan av-plan-exclusions summary");
  await visible(".start.plan av-plan-exclusions li", "src/tools/Tool.java");
  await click(".start.plan .warn button", say("Umfang wie geplant setzen", "Set the scope as planned"));
  await until("only deliberate exclusions remain", () => read(() =>
    !document.querySelector("aside .pending button, .start.plan .warn button") && !!document.querySelector("aside av-plan-exclusions summary")));
  await print([say("Bewusst ausgeschlossene Dateien", "Files in the plan deliberately excluded"), "Tool.java",
    say("Ausgeschlossenes Analysewerkzeug", "Excluded analysis tool"), "data/pom.xml"]);
  console.log(lang, "manual scope edit during triage, omitted build, protected tool and PDF passed");
  // Prepare published fixture records outside the app.
  await close();
  const publish = async (support: SupportChange) => {
    const revision = (await readJournal(project)).entries.length;
    const request = { project: basename(project), revision, basis: "fixture", operation: "fixture-" + revision };
    await updateJournal(project, request, { support }, async ({ current }, at, next) => ({
      current, entry: reviewEntry(current, current, "support", next, at), support,
    }));
  };
  const question = { id: "local", version: 1 };
  await publish({ ...question, kind: "question", text: "PRIVATEQUESTION", occasion: "internal", expertise: "team", expected: "record",
    targets: [{ kind: "point", id: "DS3", key: "criterion", decisive: true }] });
  await publish({ kind: "release", question, wording: "PUBLICQUESTION" });
  await open();
  await click(".tabs .tab");
  await visible("av-support-history button");
  assert(!(await read(() => document.body.innerText.includes("PRIVATEQUESTION"))));
  await click("av-support-history button");
  await visible("av-support-history li", "PRIVATEQUESTION");
  await step(6);
  await visible("av-support-sheet", "PUBLICQUESTION");
  await print(["PUBLICQUESTION"], ["PRIVATEQUESTION"]);
  await close();
  await publish({ kind: "release", question, wording: null });
  await open();
  await step(6);
  const hidden = say("Kein freigegebener Kurztext", "No approved wording");
  await visible("av-support-sheet", hidden);
  await print([hidden], ["PRIVATEQUESTION", "PUBLICQUESTION"]);
  console.log(lang, "local question history, approved wording and withdrawal in sheet and PDF passed");
  await click("header .open-interview");
  await input("av-interview textarea[name=use]", "LOCALFACT");
  await input("av-interview textarea[name=data]", "DRAFTONLY");
  const show = dialog.showMessageBoxSync;
  let warned = false;
  dialog.showMessageBoxSync = () => { warned = true; return 0; };
  try {
    win.close();
    await until("unsaved draft warning", async () => warned);
  } finally { dialog.showMessageBoxSync = show; }
  await click("av-interview article:has(textarea[name=use]) button");
  await input("av-interview input[name=origin]", "local brief");
  await choose("select[name=certainty]", "known");
  await adopt();
  await visible("av-interview article", "LOCALFACT");
  assert.equal(await read(() => document.querySelector<HTMLTextAreaElement>("av-interview textarea[name=data]")!.value), "DRAFTONLY");
  await input("av-interview textarea[name=data]", "");
  await click("av-interview button.new");
  await input("av-interview textarea[name=text]", "LOCALQUESTION");
  await input("av-interview input[name=occasion]", "new information");
  await input("av-interview input[name=expertise]", "operations");
  await input("av-interview input[name=expected]", "confirmation");
  await choose("select.target", "frame/threat");
  await choose("select.importance", "yes");
  await adopt();
  await visible("av-interview .question", "LOCALQUESTION");
  await click("av-interview button.leave");
  await click("av-closing .warn a.mono", say("Bedrohungsannahme", "Threat assumption"));
  await click("av-interview .question button.clarify");
  await choose("select[name=status]", "resolved");
  await choose("select[name=scope]", "external");
  await input("av-interview textarea[name=reason]", "LOCALREASON");
  await input("av-interview input[name=source]", "team");
  await adopt();
  await click("av-interview .question button.reconfirm");
  await adopt();
  await click("av-interview button.leave");
  assert(!JSON.stringify((await readJournal(project)).entries).includes("DRAFTONLY"));
  await print([hidden], ["LOCALFACT", "LOCALQUESTION", "LOCALREASON"]);
  console.log(lang, "local interview, independent drafts, clarification, explicit confirmation and PDF passed");
  writeFileSync(join(home, "passed"), "ok");

  async function checkOrigins() {
    const { createHash } = await import("node:crypto");
    const prepare = (path: string) => {
      const id = createHash("sha256").update(path.toLowerCase()).digest("hex").slice(0, 16);
      const dir = join(home, "data/projects", id);
      mkdirSync(path, { recursive: true });
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, "opened.json"), JSON.stringify({ root: path }));
      writeFileSync(join(dir, "project.json"), JSON.stringify({ root: path, threat: null, scope: null }));
      writeFileSync(join(dir, "check.txt"), "NorthNote <button>OnlyNorth</button>");
      return { dir, id };
    };
    const request = async (path: string) => {
      await input(".opening input.path", path);
      await click(".opening button.primary");
      await visible("av-origin dialog[open]");
    };
    const inspect = async () => {
      await click("av-origin .actions button", say("Herkunft prüfen", "Check origin"));
      await click("av-origin .list button:first-child");
      await visible("av-origin pre", "NorthNote <button>OnlyNorth</button>");
      assert(!await read(() => !!document.querySelector("av-origin pre button")));
    };
    const mixed = prepare(root);
    await request(root);
    await inspect();
    assert(await read(() => !!document.querySelector("av-origin button.primary:disabled")));
    await click("av-origin .actions button:first-child");
    assert(!existsSync(join(mixed.dir, "besuch.json")));
    await visible("av-projects", say("Frühere Daten ungeklärt", "Earlier data unresolved"));
    await click("av-projects button", say("Herkunft prüfen", "Check origin"));
    await click("av-origin .actions button", say("Getrennt neu beginnen", "Start a separate review"));
    await visible("nav.steps");
    await close();
    assert.equal(readFileSync(join(mixed.dir, "check.txt"), "utf8"), "NorthNote <button>OnlyNorth</button>");
    const path = join(home, "confirmed");
    const known = prepare(path);
    await request(path);
    await inspect();
    await click("av-origin input");
    writeFileSync(join(known.dir, "check.txt"), "NorthNote <button>OnlyNorth</button> changed");
    await click("av-origin button.primary");
    await visible("av-origin [role=alert]");
    await inspect();
    await click("av-origin input");
    await click("av-origin button.primary");
    await visible("nav.steps");
    assert(!existsSync(known.dir));
    assert(existsSync(join(home, "data/projects/verified", known.id, "check.txt")));
    let chosen = false;
    dialog.showSaveDialog = async () => {
      chosen = true;
      writeFileSync(join(home, "data/projects/verified", known.id, "check.txt"), "changed during save");
      return { canceled: false, filePath: archive };
    };
    const stale = await read((id: string) => (window as Window & typeof globalThis & {
      ainalyxr: { saveExport(id: string): Promise<{ ok: boolean }> };
    }).ainalyxr.saveExport(id), known.id);
    assert(chosen && !stale.ok && !existsSync(archive));
    console.log(lang, "origin inspection, cancellation, separate review, stale confirmation and stale ZIP passed");
    writeFileSync(join(home, "passed"), "ok");
  }
}

// Replace the OS file choosers and cancel the discard prompt. Use the actual sandboxed
// window, production preload and service process, without taking desktop focus.
app.dock?.hide();
dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [root] });
const archive = join(home, "Prüfung & Export.zip");
dialog.showSaveDialog = async (...args: unknown[]) => {
  const { defaultPath } = args.at(-1) as { defaultPath: string };
  assert.match(defaultPath, /\.(pdf|zip)$/);
  if (defaultPath.endsWith(".pdf")) {
    const win = args[0] as BrowserWindow;
    const source = await win.webContents.executeJavaScript(
      "document.querySelector('.print-host .cover av-logo img')?.currentSrc");
    const expected = readFileSync(resolve("../../docs/branding/logo.png")).toString("base64");
    assert(source === "data:image/png;base64," + expected, "Missing or incorrect PDF cover wordmark");
  }
  return { canceled: false, filePath: defaultPath.endsWith(".zip") ? archive : pdf };
};
app.once("browser-window-created", (_, win) => {
  win.show = () => {};
  win.webContents.setBackgroundThrottling(false);
  // Give navigation its own deadline instead of charging it to the first UI assertion.
  win.webContents.once("did-finish-load", () => void runChecks().then(() => app.quit(), async (error: unknown) => {
    console.error(error);
    console.error(await win.webContents.executeJavaScript("(document.querySelector('dialog[open], .dialog[role=dialog]') || document.body).innerText.slice(0, 1400)"));
    app.exit(1);
  }));
  async function runChecks() {
    if (process.platform === "linux") {
      // Check the running renderer, not just the requested BrowserWindow settings.
      const pid = win.webContents.getOSProcessId();
      const status = readFileSync(`/proc/${pid}/status`, "utf8");
      assert.match(status, /^NoNewPrivs:\s+1$/m);
      assert.match(status, /^Seccomp:\s+2$/m);
      for (const flag of ["no-sandbox", "disable-seccomp-filter-sandbox"]) {
        assert(!app.commandLine.hasSwitch(flag), "Disabled renderer protection: " + flag);
      }
      assert(await win.webContents.executeJavaScript("typeof process === 'undefined' && typeof require === 'undefined'"));
      console.log(lang, firstReview ? "first review" : "regular", "Linux renderer has seccomp, no new privileges and no Node globals");
    }
    await exercise(win);
  }
});
require(resolve("dist/main.cjs"));

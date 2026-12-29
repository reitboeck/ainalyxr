import { afterEach, describe, expect, it } from "vitest";
import { MENU_ITEMS, pdfOptions, reportName } from "../src/contract.js";
import { D, setDesktopLanguage } from "../src/texts.js";

describe("the desktop shell's texts", () => {
  afterEach(() => setDesktopLanguage("de"));

  it("takes English when the service names it and German for anything else", () => {
    expect(setDesktopLanguage("en")).toBe("en");
    expect(D().menu.edit).toBe("Edit");
    expect(D().quit.running(2)).toBe("2 analyses are still running.");
    for (const other of [undefined, null, "fr", 7]) expect(setDesktopLanguage(other)).toBe("de");
    expect(D().menu.edit).toBe("Bearbeiten");
  });

  it("offers the report and prints its footer in the language set, with fixed text only", () => {
    setDesktopLanguage("en");
    expect(reportName(null, "2026-12-04", D().reportFile)).toBe("ainalyxr-report-project-2026-12-04.pdf");
    const footer = pdfOptions(D().pdf).footerTemplate;
    expect(footer).toContain("Review report, interim state without verdict");
    expect(footer).not.toMatch(/\$\{|\{\{/);
  });

  // decision 52: language and colours are set in a dialog that the menu opens.
  it("lets the menu ask for the settings, named in both languages", () => {
    expect(MENU_ITEMS).toContain("settings");
    expect(D().menu.settings).toBe("Einstellungen …");
    setDesktopLanguage("en");
    expect(D().menu.settings).toBe("Settings …");
  });

  it("lets the help menu open the handbook, named in both languages", () => {
    expect(MENU_ITEMS).toContain("handbook");
    setDesktopLanguage("de");
    expect(D().menu.handbook).toBe("Handbuch");
    setDesktopLanguage("en");
    expect(D().menu.handbook).toBe("Handbook");
  });
});

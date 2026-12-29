import { afterEach, describe, expect, it } from "vitest";
import type { UsageTotals } from "../src/app/api.js";
import { setLanguage } from "../src/app/i18n/index.js";
import { usageCell, usageModel } from "../src/app/usage.js";

const totals = (over: Partial<UsageTotals> = {}): UsageTotals => ({
  since: "2026-12-05T09:00:00.000Z", backfilled: 0, calls: 3, inputTokens: 1_240_000, outputTokens: 86_400, unknown: 0, byModel: [],
  byOutcome: { gespeichert: 3, verworfen: 0, ohneAntwort: 0, abgebrochen: 0 }, ...over,
});

// decision 79: the project's consumption in the status bar, as the clients reported it, never estimated.
describe("the consumption in the status bar", () => {
  afterEach(() => setLanguage("de"));

  it("shows the totals short in the cell and exact in its title", () => {
    const cell = usageCell(totals())!;
    expect(cell.label).toBe("Tokens: 1,2 Mio. / 86.000");
    expect(cell.title).toContain("1.240.000 hinein (Eingabe), 86.400 heraus (Ausgabe)");
    expect(cell.title).toContain("Nichts davon ist geschätzt");
  });

  it("names calls of unknown consumption instead of counting them as nothing", () => {
    expect(usageCell(totals({ unknown: 2 }))!.label).toBe("Tokens: 1,2 Mio. / 86.000 · 2 unbekannt");
    expect(usageCell(totals({ unknown: 1 }))!.title).toMatch(/Bei 1 Aufruf ist der Verbrauch nicht bekannt und nicht mitgezählt\.$/);
  });

  it("says that no call was made yet, and shows nothing without a project", () => {
    expect(usageCell(totals({ calls: 0, inputTokens: 0, outputTokens: 0 }))!.label).toBe("Tokens: noch kein Aufruf");
    expect(usageCell(null)).toBeNull();
    expect(usageCell(undefined)).toBeNull();
  });

  it("speaks English as well", () => {
    setLanguage("en");
    expect(usageCell(totals({ unknown: 1 }))!.label).toBe("Tokens: 1.2 million / 86,000 · 1 unknown");
  });

  it("names a model row by provider and model, or says neither was named", () => {
    expect(usageModel("claude", "claude-opus-5-5")).toBe("Claude, claude-opus-5-5");
    expect(usageModel(null, null)).toBe("nicht genannt");
  });
});

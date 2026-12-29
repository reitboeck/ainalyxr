import { afterEach, describe, expect, it } from "vitest";
import type { FileView, FindingView, ReviewView } from "../src/app/api.js";
import { hintRows } from "../src/app/hints.js";
import { setLanguage, T } from "../src/app/i18n/index.js";

// decision 77: a hint under "look more closely" can be taken over as a finding at a check point.
const sha = "a".repeat(64);
const file = (over: Partial<NonNullable<FileView["explanation"]>> = {}): FileView => ({
  entry: { path: "src/lager.py", lines: 40, bytes: 900, kind: "code", language: "python", inScope: true, sha256: sha },
  explanation: {
    stale: false, run: { at: "2026-12-05T10:00:00Z" },
    info: { hinsehen: [{ zeile: 12, worauf: "Eingabe ungeprüft.", check: "ok" }, { zeile: 3, worauf: "Nur die Zeile.", check: "line_only" }, { zeile: 20, worauf: "Verschoben.", check: "moved" }] },
    unseen: [], sections: [], moved: 0, dropped: 0, open: [], ...over,
  },
} as unknown as FileView);
const review = (findings: Partial<FindingView>[] = []) => ({
  points: [{ id: "GD0", question: "Vorgabe?" }, { id: "SE2", question: "Werden Eingaben geprüft?" }],
  findings,
}) as unknown as Pick<ReviewView, "points" | "findings">;

describe("hints from a file comment as findings", () => {
  afterEach(() => setLanguage("de"));

  it("can be taken over only with a checked place, and only once the check points exist", () => {
    const rows = hintRows(file(), review());
    expect(rows.map((r) => [r.index, r.why, r.points.map((p) => p.id)])).toEqual([[0, null, ["GD0", "SE2"]], [1, "unplaced", []], [2, null, ["GD0", "SE2"]]]);
    expect(hintRows(file(), null).map((r) => r.why)).toEqual(["notFixed", "unplaced", "notFixed"]);
    expect(hintRows(file({ stale: true }), review()).every((r) => r.why === "stale")).toBe(true);
  });

  it("show where they already stand, matched by their source and never by their wording", () => {
    const from = { path: "src/lager.py", sha256: sha, at: "2026-12-05T10:00:00Z", index: 0 };
    const rows = hintRows(file(), review([
      { n: 4, point: "SE2", text: "anders formuliert", from },
      // Another comment of the same file, or another file, is another source.
      { n: 5, point: "GD0", text: "Eingabe ungeprüft.", from: { ...from, at: "2026-12-01T10:00:00Z" } },
      { n: 6, point: "GD0", text: "Eingabe ungeprüft.", from: { ...from, path: "src/anders.py" } },
      { n: 7, point: "GD0", text: "Eingabe ungeprüft." },
    ]));
    expect(rows[0]).toMatchObject({ taken: [{ n: 4, point: "SE2" }], points: [{ id: "GD0", question: "Vorgabe?" }] });
    expect(rows[2]!.taken).toEqual([]);
    expect(T().shell.about.taken(4, "SE2")).toBe("Als B4 an SE2 übernommen.");
    setLanguage("en");
    expect(T().shell.about.asFinding).toBe("Take over as a finding …");
  });

  it("name their origin in the check sheet's line", () => {
    expect(T().review.sheet.finding(4, "SE2", "offen", false, "Eingabe ungeprüft", "src/lager.py")).toBe("B4 an SE2 (offen, aus dem Kommentar zu src/lager.py): Eingabe ungeprüft.");
    expect(T().review.sheet.finding(4, "SE2", "offen", false, "Eingabe ungeprüft")).toBe("B4 an SE2 (offen): Eingabe ungeprüft.");
  });
});

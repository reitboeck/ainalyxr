import { describe, expect, it } from "vitest";
import { testCommand, type TestEdit } from "../src/app/test-evidence.js";

const report = { id: "run", version: 3, source: "workshop", state: "build" };
const edit = { kind: "result", report } as const;
function form() {
  const data = new FormData();
  for (const [k, v] of Object.entries({ area: "cache", target: "DS3", result: "deleted", limits: "copies",
    matched: "on", scope: "files", files: "a.py", outcome: "passed", sufficient: "yes" })) data.set(k, v);
  return data;
}

describe("reviewer's test evidence", () => {
  it("binds only the source version and explicit scope, never a copy of the source", () => {
    const data = form();
    data.append("files", "b.py");
    const result = testCommand(edit, data);
    expect(result).toMatchObject({ kind: "result", version: 1, target: "DS3", paths: ["a.py", "b.py"], matched: true });
    expect(result?.kind === "result" && result.test).toEqual({ id: "run", version: 3 });
    data.set("scope", "all");
    expect(testCommand(edit, data)).toMatchObject({ paths: null });
  });
  it.each(["matched", "scope", "files", "outcome", "sufficient", "limits", "area", "result", "target"])("requires %s", key => {
    const data = form();
    data.delete(key);
    expect(testCommand(edit, data)).toBeNull();
  });
  it("requires a fresh assessment and a reason for withdrawal", () => {
    const data = form();
    data.set("outcome", "failed");
    expect(testCommand(edit, data)).toBeNull();
    data.set("sufficient", "no");
    const previous = { id: "a", version: 1, test: { id: "run", version: 2 }, target: "TE3", area: "all", result: "passed",
      limits: "none", outcome: "passed" as const, sufficient: true, all: true, files: {}, criterion: null, gaps: [] };
    const retire: TestEdit = { kind: "retire", previous };
    expect(testCommand({ ...edit, previous: retire.previous }, data)).toMatchObject({ id: "a", version: 2, target: "TE3", sufficient: false });
    expect(testCommand(retire, data)).toBeNull();
    data.set("reason", "  wrong build ");
    expect(testCommand(retire, data)).toEqual({ kind: "retire", id: "a", version: 2, reason: "wrong build" });
  });
});

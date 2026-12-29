import type { TestCommand, TestReport, TestResult, TestOutcome } from "../../../../packages/core/src/test-evidence.js";

export type TestEdit = { kind: "test"; report?: TestReport } |
  { kind: "result"; report: TestReport; previous?: TestResult } | { kind: "retire"; previous: TestResult };

export function testCommand(edit: TestEdit, data: FormData): TestCommand | null {
  const value = (key: string) => String(data.get(key) ?? "").trim();
  const next = (prev?: TestReport | TestResult) => ({ id: prev?.id ?? crypto.randomUUID(), version: (prev?.version ?? 0) + 1 });
  if (edit.kind === "test") {
    const source = value("source"), state = value("state");
    return source && state && (source !== edit.report?.source || state !== edit.report.state)
      ? { kind: "test", ...next(edit.report), source, state } : null;
  }
  if (edit.kind === "retire") return value("reason") ? { kind: "retire", ...next(edit.previous), reason: value("reason") } : null;
  const target = edit.previous?.target ?? value("target"), outcome = value("outcome") as TestOutcome;
  const area = value("area"), result = value("result"), limits = value("limits");
  const sufficient = value("sufficient") === "yes";
  const paths = value("scope") === "all" ? null : data.getAll("files").map(String);
  if (!target || !area || !result || !limits || !["passed", "failed", "gap", "contradiction"].includes(outcome) ||
      !["yes", "no"].includes(value("sufficient")) || value("matched") !== "on" ||
      (sufficient && outcome !== "passed") || !["all", "files"].includes(value("scope")) || paths?.length === 0) return null;
  const { id, version } = edit.report;
  return { kind: "result", ...next(edit.previous), test: { id, version }, target, area, result, limits, matched: true, paths, outcome, sufficient };
}

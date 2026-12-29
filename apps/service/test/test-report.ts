import { sourceOf, type TestCommand } from "@ainalyxr/core";
import type { Project } from "../src/project.js";

export async function publishTest(p: Project, change: TestCommand) {
  const { project, revision, basis } = await p.states();
  await p.adopt(change, { project, revision, basis, operation: crypto.randomUUID() });
}

export async function judgeMet(p: Project, id: string, paths: string[] | null = null) {
  if (sourceOf(id) === "T") {
    const test = { id: "protocol-" + id, version: 1 };
    await publishTest(p, { kind: "test", ...test, source: "laboratory", state: "build 1" });
    await publishTest(p, { kind: "result", test, id: "case-" + id, target: id, version: 1, area: "invented",
      result: "test passed", limits: "all scenarios", outcome: "passed", sufficient: true, matched: true, paths });
  }
  await p.changeReview({ verdict: { id, v: "erfuellt", covered: true } });
}

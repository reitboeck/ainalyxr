import { describe, expect, it } from "vitest";
import { SupportIndex, validSupportChange, type SupportChange } from "../src/review-support.js";

const target = { key: "criterion-DS3", kind: "point", id: "DS3", decisive: true } as const;
const question = { kind: "question", id: "q", version: 1, text: "private question", expertise: "operations",
  occasion: "incident", expected: "deletion report", targets: [target, { ...target, key: "criterion-RE1", id: "RE1" }] } satisfies SupportChange;
const ref = { id: question.id, version: 1 };

describe("question versions, effects and today's output permission", () => {
  it("counts a question and its affected targets separately and keeps partial answers open", () => {
    const index = new SupportIndex();
    expect(index.append(2, question)).toBe(true);
    expect(index.append(3, { ...question, id: "second", targets: [target] })).toBe(true);
    expect(index.summary()).toMatchObject({ open: 2, targets: 2, decisive: 2 });
    const answer = { kind: "clarification", question: ref, target: target.key, status: "partial", reason: "one copy",
      proof: null, basis: null, source: "operations" };
    expect(index.append(4, answer)).toBe(true);
    expect(index.output(4)[0]?.targets[0]?.status).toBe("partial");
    expect(index.append(5, { ...answer, status: "resolved" })).toBe(false);
    expect(index.append(5, { ...answer, status: "resolved", basis: "checked" })).toBe(true);
    expect(index.output(5)[0]?.targets.map(t => t.id)).toEqual(["RE1"]);
    expect(index.output(2)[0]?.targets).toHaveLength(2);
    expect(index.output(1)).toEqual([]);
    expect(JSON.stringify(index)).toBe("{}");
    expect(JSON.stringify(index.output(4))).not.toMatch(/private|operations|one copy|criterion/);
  });

  it("rejects foreign, duplicate or text-bearing links in frozen outputs", () => {
    const index = new SupportIndex();
    index.append(1, question);
    const effects = index.effects();
    expect(index.validEffects(effects)).toBe(true);
    expect(index.validEffects([...effects, effects[0]])).toBe(false);
    expect(index.validEffects([{ ...effects[0], reason: "private" }])).toBe(false);
    expect(index.validEffects([{ ...effects[0], id: "DS2" }])).toBe(false);
    index.append(2, { ...question, version: 2 });
    expect(index.validEffects(effects)).toBe(false);
  });

  it("never substitutes a later question or wording for an earlier revision", () => {
    const index = new SupportIndex();
    const release = { kind: "release", question: ref, wording: "public 1" };
    expect(index.append(1, release)).toBe(false);
    expect(index.append(1, question)).toBe(true);
    expect(index.append(2, release)).toBe(true);
    expect(index.output(1)[0]?.wording).toBe("public 1");
    expect(index.append(3, { ...question, version: 2, text: "new" })).toBe(true);
    expect(index.output(3)[0]?.wording).toBeNull();
    expect(index.append(4, { ...release, question: { ...ref, version: 2 }, wording: "public 2" })).toBe(true);
    expect(index.output(1)[0]?.wording).toBe("public 1");
    expect(index.append(5, { ...release, wording: null })).toBe(true);
    expect(index.output(1)[0]?.wording).toBeNull();
    expect(index.output(3)[0]?.wording).toBe("public 2");
  });

  it("rejects malformed or out-of-sequence records, unrelated IDs and private extra fields", () => {
    const index = new SupportIndex();
    for (const bad of [null, [], {}, { ...question, targets: [] }, { ...question, draft: "never" },
      { ...question, targets: [target, target] }, { ...question, targets: [{ ...target, title: "never" }] },
      { ...question, version: 2 }, { ...question, text: " " }]) expect(index.append(1, bad)).toBe(false);
    expect(index.append(1, question)).toBe(true);
    expect(index.append(1, { ...question, version: 2 })).toBe(false);
    expect(index.append(2, { kind: "test", id: "q", version: 2, basis: "report" })).toBe(false);
    expect(index.append(2, { kind: "test", id: "report", version: 1, basis: "build" })).toBe(true);
    const result = { kind: "result", id: "record", version: 1, target: target.key, test: { id: "report", version: 1 },
      basis: "review", outcome: "passed", sufficient: true };
    expect(index.append(3, { ...result, test: ref })).toBe(false);
    for (const outcome of ["failed", "gap", "contradiction"]) expect(validSupportChange({ ...result, outcome })).toBe(false);
    expect(index.append(3, result)).toBe(true);
    expect(index.summary()).toMatchObject({ tests: 1, results: 1 });
    const answer = { kind: "clarification", question: ref, target: target.key, status: "resolved", reason: "checked",
      proof: { id: "record", version: 1 }, basis: "checked", source: null };
    expect(index.append(4, { ...answer, target: "criterion-RE1" })).toBe(false);
    expect(index.append(4, answer)).toBe(true);
    expect(index.append(5, { kind: "test", id: "report", version: 2, basis: "new build" })).toBe(true);
    expect(index.append(6, answer)).toBe(false);
  });

  it("excludes only a known different endpoint and keeps uncertain access on hold", () => {
    const index = new SupportIndex();
    expect(index.append(1, { kind: "restriction", id: "local", version: 1,
      recipient: { provider: "lmstudio", access: "endpoint-A" }, materials: ["docs"], state: "denied", reason: "internal" })).toBe(true);
    expect(index.held("lmstudio", "endpoint-B", ["docs"])).toBe(false);
    expect(index.held("lmstudio", "endpoint-A", ["structure"])).toBe(false);
    expect(index.held("lmstudio", "unknown", ["docs"])).toBe(true);
  });

  it("extends older guidance holds without changing records or extending new guidance holds", () => {
    const index = new SupportIndex();
    const old = { kind: "restriction", id: "before", version: 1, recipient: { provider: "claude", access: "team" },
      materials: ["docs", "guidance"], state: "unknown", reason: "pending" };
    expect(index.append(1, old)).toBe(true);
    expect(index.held("claude", undefined, ["environment"])).toBe(true);
    expect(index.held("claude", undefined, ["source"])).toBe(false);
    expect(index.held("codex", undefined, ["environment"])).toBe(false);
    expect(old.materials).toEqual(["docs", "guidance"]);
    expect(index.append(2, { ...old, id: "bad", materialVersion: 3 })).toBe(false);
    expect(index.append(2, { ...old, id: "new", materialVersion: 2 })).toBe(true);
    expect(index.append(3, { ...old, version: 2, state: "lifted" })).toBe(true);
    expect(index.held("claude", undefined, ["environment"])).toBe(false);
    expect(index.held("claude", undefined, ["guidance"])).toBe(true);
  });

  it("retains a provider hold until its explicit removal", () => {
    const index = new SupportIndex();
    const hold = { kind: "restriction", id: "hold", version: 1, recipient: { provider: "claude", access: "team" },
      materials: ["source"], state: "unknown", reason: "scope" };
    expect(index.append(1, { ...hold, recipient: { ...hold.recipient, token: "secret" } })).toBe(false);
    expect(index.append(1, hold)).toBe(true);
    expect(index.held("claude")).toBe(true);
    expect(index.held("codex")).toBe(false);
    expect(index.append(2, { ...hold, state: "lifted", version: 2 })).toBe(true);
    expect(index.held("claude")).toBe(false);
  });
});

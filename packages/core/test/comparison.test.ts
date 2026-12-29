import { describe, expect, it } from "vitest";
import { compareStates } from "../src/comparison.js";
import { emptyReview, type StoredFinding } from "../src/review.js";
import { historicalReview, type ReviewState } from "../src/review-history.js";

function state(): ReviewState {
  return {
    id: "A", project: "one", revision: 1, at: "before", name: "same", trigger: "manual", rules: 1, lang: "de",
    manifest: { readAt: "read", git: null, scope: { extensions: [".py"], excludedDirs: [] }, guidance: [], docs: [],
      files: [{ path: "pkg/a.py", sha256: "a", selected: true, readable: true, kind: "code" }], gaps: [] },
    frame: { environment: null, threat: null, catalogueHash: null }, pending: [], overviewAt: "overview",
    assessment: {
      standard: { classification: "confirmed", acceptedAt: null, mandatory: [] }, decisionReasons: [],
      need: "normal", hostile: false, answersHash: "input", environment: null,
      points: [{ id: "GD1", must: false, verdict: "erfuellt", reasons: [], basis: { files: { "pkg/a.py": "a" }, criterion: "one" },
        answered: true, newDeviation: false, openGroups: [] }],
      rule: { holds: true, blocking: [], stale: [] }, findings: [],
    },
    result: historicalReview(emptyReview(), {}),
  };
}

describe("comparison matrix", () => {
  it("uses project identity, never names, language, read time or Git revision to determine equivalence", () => {
    const a = state(), b = state();
    expect(compareStates(a, { ...b, project: "other" })).toBeNull();
    b.lang = "en";
    b.manifest.git = "new";
    b.manifest.readAt = "later";
    expect(compareStates(a, b)).toMatchObject({ comparable: true, standard: false, facts: null, decision: false,
      files: [{ change: "same" }], points: [{ change: "same" }] });
  });

  it.each(["link", "unreadable", "untracked", "noGitDir"])("preserves uncertainty in both directions for %s", (reason) => {
    const a = state(), b = state();
    b.manifest.files = [];
    b.manifest.gaps = [{ path: reason === "noGitDir" ? "pkg/" : "pkg/a.py", reason }];
    for (const pair of [[a, b], [b, a]] as const) {
      expect(compareStates(...pair)!.files.find((f) => f.path === "pkg/a.py")?.change).toBe("unknown");
    }
  });

  it.each(["classification", "rules"])("preserves references but never infers a new duty on missing or incompatible %s", (why) => {
    const a = state(), b = state();
    b.manifest.files[0]!.sha256 = "b";
    if (why === "classification") b.assessment = null;
    else b.rules++;
    expect(compareStates(a, b)).toMatchObject({ comparable: false, standard: null,
      points: [{ change: "unknown", newMust: false, verdict: false, retained: false, files: [0] }] });
  });

  it("separates changes of scope, role, documentation and mandatory status from the bytes", () => {
    const a = state(), b = state();
    Object.assign(b.manifest.files[0]!, { selected: false, kind: "text" });
    b.manifest.docs = ["pkg/a.py"];
    b.assessment!.points[0]!.must = true;
    const c = compareStates(a, b)!;
    expect(c.files[0]).toMatchObject({ change: "same", selection: true, role: true, docs: true, docSelected: true });
    expect(c.points[0]?.newMust).toBe(true);
    expect(compareStates(b, a)!.points[0]?.newMust).toBe(false);
  });

  it("never matches by number or wording and never interprets disappearance as a fix", () => {
    const a = state(), b = state();
    const f: StoredFinding = { id: "old", n: 1, point: "GD1", text: "same", places: [], answerAt: "then", v: "stimmt", at: "then" };
    a.result.findings = [f];
    b.result.findings = [{ ...f, id: "next", n: 2 }];
    expect(compareStates(a, b)!.findings.map((row) => row.status)).toEqual(["inactive", "new"]);
    b.result.findings = [{ ...f }];
    expect(compareStates(a, b)!.findings[0]?.status).toBe("continued");
    b.assessment!.points[0]!.basis.criterion = "two";
    expect(compareStates(a, b)!.findings[0]?.status).toBe("unknown");
  });

  it("represents all possible copies without expanding the cross product", () => {
    const make = (dir: string) => {
      const review = state();
      const f = review.manifest.files[0]!;
      review.manifest.files = Array.from({ length: 3000 }, (_, i) => ({ ...f, path: dir + "/" + i + ".py" }));
      return review;
    };
    const c = compareStates(make("a"), make("b"))!;
    expect(c.moves).toHaveLength(1);
    expect(c.moves[0]!.before).toHaveLength(3000);
    expect(c.moves[0]!.after).toHaveLength(3000);
    expect(c.files.every((f) => f.candidates === 0)).toBe(true);
  });
});

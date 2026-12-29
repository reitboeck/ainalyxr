import { strict as assert } from "node:assert";
import { test } from "node:test";
import { assessAudit } from "./check-audit.ts";

function report(severity?: string) {
  return JSON.stringify({
    metadata: { vulnerabilities: { info: 0, low: 0, moderate: 0, high: 0, critical: 0, ...(severity ? { [severity]: 1 } : {}) } },
    advisories: severity ? { example: { severity } } : {},
  });
}

test("only high and critical findings fail a complete audit", () => {
  assert(assessAudit(report(), 0));
  for (const level of ["low", "moderate", "info"]) assert(assessAudit(report(level), 1));
  for (const level of ["high", "critical"]) assert(!assessAudit(report(level), 1));
});

test("incomplete reports, registry errors and mismatched exit codes fail closed", () => {
  for (const body of ["", "{}", '{"error":{}}', report("unknown"), report().replace('"high":0', '"high":1')]) {
    assert.throws(() => assessAudit(body, 0));
  }
  assert.throws(() => assessAudit(report(), 1));
  assert.throws(() => assessAudit(report(), null));
  assert.throws(() => assessAudit(report("high"), 0));
});

// Treat unavailable, incomplete and filtered reports differently from an empty advisory list.
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";

const levels = ["info", "low", "moderate", "high", "critical"];

export function assessAudit(json: string, status: number | null): boolean {
  const report = JSON.parse(json);
  assert(report && !report.error && report.advisories && !Array.isArray(report.advisories) &&
    typeof report.advisories === "object", "Missing advisory report");
  const counts = report.metadata?.vulnerabilities;
  const rows = Object.values<{ severity: string }>(report.advisories);
  assert(rows.every(row => levels.includes(row.severity)), "Unknown severity");
  for (const level of levels) {
    assert.equal(counts?.[level], rows.filter(row => row.severity === level).length, "Incomplete report: " + level);
  }
  assert.equal(status, rows.length ? 1 : 0, "Inconsistent audit exit code");
  return !counts.high && !counts.critical;
}

if (import.meta.main) {
  for (const scope of [[], ["--prod"]]) {
    const run = spawnSync("pnpm", ["audit", "--json", "--audit-level", "info", ...scope],
      { encoding: "utf8", timeout: 120_000, maxBuffer: 8 * 1024 * 1024 });
    console.log(scope.length ? "Production dependencies" : "All dependencies");
    try {
      if (run.error) throw run.error;
      const passed = assessAudit(run.stdout, run.status);
      const report = JSON.parse(run.stdout);
      console.log(report.metadata.vulnerabilities);
      for (const [id, row] of Object.entries<Record<string, unknown>>(report.advisories)) {
        console.log(JSON.stringify({ id, severity: row.severity, package: row.module_name, advisory: row.url }));
      }
      if (!passed) process.exitCode = 1;
    } catch {
      console.error("Could not verify the audit result. Check the registry and run pnpm audit locally.");
      process.exitCode = 1;
    }
  }
}

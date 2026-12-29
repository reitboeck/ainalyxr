import { describe, expect, it } from "vitest";
import type { Job } from "../src/app/api.js";
import { allJobs, failureText, includeStarted, JobWatch, nextNotices, withMessage } from "../src/app/notices.js";

const job = (id: string, status: Job["status"], kind: Job["kind"] = "triage", target = "/p"): Job => ({
  id, kind, target, status, startedAt: "2026-12-03T12:26:57.755Z", ...(status === "failed" ? { error: "Failed to authenticate" } : {}),
});

describe("history-only answers", () => {
  it("explains why an answer did not take effect even if it had no findings", () => {
    const late = nextNotices([], [{ ...job("1", "done", "check", "MA1"), historyOnly: true }]);
    expect(late[0]?.text).toMatch(/MA1.*nur im Verlauf/);
    expect(nextNotices(late, [job("2", "done", "check", "MA1")])).toEqual([]);
  });
});

describe("failure banner", () => {
  it("keeps polling after a start even if the first summary fails, without replaying an older job", () => {
    const watch = new JobWatch();
    const first = job("1", "done");
    watch.begin([first]);
    const jobs = includeStarted([first], [job("1", "running"), job("2", "running")]);
    expect(jobs).toEqual([first, job("2", "running")]);
    expect(watch.pending(jobs)).toBe(true);
    const finished = [first, job("2", "done")];
    expect(watch.observe(finished)).toEqual([finished[1]]);
    expect(watch.pending(finished)).toBe(false);
    expect(watch.pending(includeStarted(finished, job("3", "failed")))).toBe(true);
  });

  it("names the call and its start", () => {
    expect(failureText(job("1", "failed", "explain", "src/a.ts"))).toMatch(/^Kommentar zu src\/a\.ts, gestartet um \d\d:\d\d:57 Uhr: Failed to authenticate$/);
  });

  it("does not report an old failure again after a reload, even while something else runs", () => {
    const watch = new JobWatch();
    const jobs = [job("1", "failed"), job("2", "done"), job("3", "running", "explain", "src/a.ts")];
    watch.begin(jobs);
    expect(watch.pending(jobs)).toBe(true);
    expect(nextNotices([], watch.observe(jobs))).toEqual([]);
  });

  it("reports a job that was running at the reload and fails later, once", () => {
    const watch = new JobWatch();
    watch.begin([job("1", "running")]);
    const finished = watch.observe([job("1", "failed")]);
    expect(nextNotices([], finished)[0]?.text).toContain("Sichtung");
    expect(watch.observe([job("1", "failed")])).toEqual([]);
    expect(watch.pending([job("1", "failed")])).toBe(false);
  });

  it("notices a job that failed before it was ever seen running", () => {
    const watch = new JobWatch();
    watch.begin([]);
    expect(watch.pending([job("1", "failed")])).toBe(true);
    expect(nextNotices([], watch.observe([job("1", "failed")]))).toHaveLength(1);
  });

  it("removes a failure when the same call succeeds, and only then", () => {
    const failed = nextNotices([], [job("1", "failed", "part", "A")]);
    expect(nextNotices(failed, [job("2", "done", "part", "B")])).toEqual(failed);
    expect(nextNotices(failed, [job("3", "done", "part", "A")])).toEqual([]);
  });

  it("leaves a message that belongs to no call in place", () => {
    const other = [{ text: "Kein gültiges JSON.", job: null }];
    expect(nextNotices(other, [job("1", "done")])).toEqual(other);
  });
});

describe("cancelled calls", () => {
  const cancelled = (id: string, sent: boolean, target = "/p"): Job => ({ ...job(id, "cancelled", "part", target), sent });

  it("says what is lost and what is not known", () => {
    const text = nextNotices([], [cancelled("1", true, "A")])[0]?.text;
    expect(text).toContain("Projektüberblick des Teils „A“");
    expect(text).toContain("bleibt verbraucht");
  });
  it("claims that nothing was sent only when the service says so", () => {
    expect(nextNotices([], [cancelled("1", false, "A")])[0]?.text).toBe("Abgebrochen, bevor etwas gesendet wurde: Projektüberblick des Teils „A“.");
    expect(nextNotices([], [job("1", "cancelled")])[0]?.text).not.toContain("bevor");
  });
  it("names each one when several are cancelled, also one after the other", () => {
    const first = nextNotices([], [cancelled("1", true, "A")]);
    const all = nextNotices(first, [cancelled("2", false, "B"), cancelled("3", true, "C")]);
    expect(all).toHaveLength(1);
    const text = all[0]?.text ?? "";
    for (const name of ["„A“", "„B“", "„C“"]) expect(text).toContain(name);
    expect(text.indexOf("„B“")).toBeGreaterThan(text.indexOf("bevor"));
  });
  it("is no failure and ends the waiting", () => {
    const watch = new JobWatch();
    watch.begin([job("1", "running")]);
    expect(watch.ended([job("1", "cancelled")])).toBe(true);
    watch.observe([job("1", "cancelled")]);
    expect(watch.pending([job("1", "cancelled")])).toBe(false);
  });
  it("lets a later success of the same call remove the banner", () => {
    expect(nextNotices(nextNotices([], [cancelled("1", true, "A")]), [job("2", "done", "part", "A")])).toEqual([]);
  });
});

describe("calls of a project opened before", () => {
  const state = (status: Job["status"]) => ({ jobs: [job("1", "done")], elsewhere: [{ root: "/anderes", job: job("2", status) }] });
  it("are watched with the others and named with their project", () => {
    const watch = new JobWatch();
    watch.begin(allJobs(state("running")));
    expect(watch.pending(allJobs(state("running")))).toBe(true);
    const finished = watch.observe(allJobs(state("failed")));
    expect(finished.map((j) => j.id)).toEqual(["2"]);
    expect(nextNotices([], finished)[0]?.text).toContain("Sichtung (aus /anderes)");
  });
  it("do not remove the banner of the same call in the project shown", () => {
    const here = nextNotices([], [job("1", "failed")]);
    expect(nextNotices(here, allJobs(state("done")).slice(1))).toEqual(here);
  });
});

describe("several notices at once", () => {
  const cancelled = (id: string, target: string): Job => ({ ...job(id, "cancelled", "part", target), sent: true });

  it("lists every failure when several calls fail together, none replaces another", () => {
    const failed = ["A", "B", "C"].map((t, i) => job(String(i), "failed", "part", t));
    const notices = nextNotices([], failed);
    expect(notices).toHaveLength(3);
    for (const name of ["„A“", "„B“", "„C“"]) expect(notices.some((n) => n.text.includes(name))).toBe(true);
  });

  it("keeps an earlier failure of another call and a message that belongs to no call", () => {
    const before = withMessage(nextNotices([], [job("1", "failed", "part", "A")]), "Kein gültiges JSON.");
    const after = nextNotices(before, [job("2", "failed", "part", "B")]);
    expect(after.map((n) => n.text.slice(0, 34))).toEqual(["Projektüberblick des Teils „A“, ge", "Kein gültiges JSON.", "Projektüberblick des Teils „B“, ge"]);
  });

  it("lets a newer failure of the same call replace its older one", () => {
    const first = nextNotices([], [{ ...job("1", "failed", "part", "A"), error: "alt" }]);
    const second = nextNotices(first, [{ ...job("2", "failed", "part", "A"), error: "neu" }]);
    expect(second).toHaveLength(1);
    expect(second[0]?.text).toContain("neu");
  });

  it("takes a cancelled call out of the shared entry when it later succeeds, and keeps the others", () => {
    const both = nextNotices([], [cancelled("1", "A"), cancelled("2", "B")]);
    const left = nextNotices(both, [job("3", "done", "part", "A")]);
    expect(left).toHaveLength(1);
    expect(left[0]?.text).toContain("„B“");
    expect(left[0]?.text).not.toContain("„A“");
  });

  it("does not list the same message twice", () => {
    expect(withMessage(withMessage([], "Kein gültiges JSON."), "Kein gültiges JSON.")).toHaveLength(1);
  });
});

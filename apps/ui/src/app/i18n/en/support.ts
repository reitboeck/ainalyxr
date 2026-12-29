import type { support as de } from "../de/support.js";

export const support: typeof de = {
  title: "Statements and clarifications", current: "Open questions in the working review", past: "Questions open when the selected cycle ended",
  history: "Questions open at that time", hidden: "No approved wording", decisive: "decisive", info: "for information",
  target: { point: "Check point", classification: "Review plan", frame: "Use and risks" },
  status: { confirm: "Reconfirm", open: "open", partial: "partly answered", stale: "check again", unchecked: "unverified",
    resolved: "resolved", downgraded: "downgraded" },
  count: (a, q, o, t, d) => `Project statements ${a} · Questions ${q}, open ${o} · Affected targets ${t}, decisive ${d}`,
  other: (r, t, e) => `Active sharing rules ${r} · Test reports ${t} · Individual results ${e}`,
  hint: "The complete texts are available locally and in the project ZIP you explicitly export.",
  show: "Load local history", hide: "Close history", loading: "Loading clarifications …", withdrawn: "Approval withdrawn",
  kind: { confirmation: "Confirmation", statement: "Statement", question: "Question", clarification: "Clarification", release: "Short wording", restriction: "Sharing",
    test: "Test report", result: "Test result" },
  certainty: { known: "known", assumed: "assumed" }, state: { unknown: "unclear", denied: "denied", lifted: "lifted" },
  all: "all", outcome: { withdrawn: "withdrawn", passed: "passed", failed: "failed", gap: "gap", contradiction: "contradiction" },
  sufficient: "Confirmed as evidence for this scope", insufficient: "Unconfirmed as evidence for this scope", reason: "Reason", source: "Source", expected: "Evidence expected",
  expertise: "Expertise", occasion: "Occasion", basis: "Basis", proof: "Evidence",
};

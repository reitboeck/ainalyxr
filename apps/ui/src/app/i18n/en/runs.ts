/** English texts on the run and its limit (decision 89); the type makes every German text required here. */
import type { runs as de } from "../de/runs.js";

const n = (x: number): string => x.toLocaleString("en-GB");
const tok = (x: number): string => (x >= 1_000_000 ? `${(x / 1_000_000).toLocaleString("en-GB", { maximumFractionDigits: 1 })}M` : x >= 1000 ? `${Math.round(x / 1000).toLocaleString("en-GB")}k` : n(x));

export const runs: typeof de = {
  limitLabel: "Limit for this run (tokens)",
  limitPlaceholder: "empty: no limit",
  limitNote: "A run is everything this confirmation starts. Before each call ainalyxr adds up what is spent, what is under way and the estimate of this call; if that would exceed the limit, the call does not leave and the run stops. What has been sent runs to its end. The limit does not replace this question.",
  limitBad: "Please enter a whole number of tokens, or leave the field empty.",
  limitTooSmall: (first) => `The limit is below the estimate of the first call (${tok(first)}); nothing would be sent.`,
  limitReach: (go, of) => (go >= of
    ? `By the estimate, all ${n(of)} calls fit under the limit.`
    : `By the estimate, ${n(go)} of ${n(of)} calls leave, then the run stops. The real consumption can differ.`),
  limitNone: (of) => `Without a limit all ${n(of)} calls leave.`,
  resumeTitle: "Resume run",
  resumeNote: "It resumes with the same model as the run; another one would take a new run.",

  settingLabel: "Limit per run",
  settingNote: "Fills in the field in the question before several calls. Empty: no limit. You can change it in every question.",
  settingSaved: "Saved.",

  heldTitle: "Stopped runs",
  unreadable: "The file of stopped runs (laeufe.json) cannot be read. A new run replaces it; what it held is not known.",
  heldPart: "Overviews of the parts",
  heldSynthesis: "Summary in stages",
  heldCheck: (points) => `Check points ${points} in groups`,
  restGroups: (names) => `Still without a stored answer: ${names}.`,
  noRestGroups: "Every group of this run has a stored answer.",
  heldLine: (what, at, limit, done, of) => `${what}: stopped on ${at} at the limit of ${tok(limit)} tokens; ${n(done)} of ${n(of)} calls stored.`,
  spent: (reported, estimated) => `Spent: ${tok(reported)} tokens as the providers reported them${estimated > 0 ? `, plus ${tok(estimated)} estimated for calls without a report` : ""}.`,
  stopped: (names) => `Not sent: ${names}.`,
  rest: (names) => `Still without a current overview: ${names}.`,
  noRest: "Every part of this run has a current overview by now.",
  changed: (what) => `Cannot resume, since the run this has changed: ${what}. Start anew.`,
  unverified: "The earlier run has no record of the confirmed material. Start a new run.",
  changes: { stand: "the state of the files or the scope", modell: "the model", prompt: "the prompt", material: "the assignment, review criteria or input", unbelegt: "the availability of the original request record" },
  synthesisAnew: "A summary in stages is not resumed but started anew; its summaries of groups are no result.",
  model: (label) => `Model: ${label}.`,
  resume: "Resume …",
  dismiss: "Dismiss",
  dismissTitle: "Take the stopped run off the list. What it stored stays.",

  stoppedNotice: (labels) => `Limit of the run reached. Not sent: ${labels}. The run is on the “Review scope” tab under “Stopped runs”.`,
  ended: "stopped at the run's limit, nothing sent",
};

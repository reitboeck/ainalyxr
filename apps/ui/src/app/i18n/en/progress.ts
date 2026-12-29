/** English texts of the area "progress"; the type makes every German text required here. */
import type { progress as de } from "../de/progress.js";

export const progress: typeof de = {
  sections: {
    L1: "What the product does", L2: "Functions", L3: "What it consists of", L4: "Structure", L5: "Components",
    L6: "Tasks of the components", L7: "Connections", L8: "Effects to the outside", sicherheit: "Certainty of the answer",
    projekt: "Project", bereiche: "Areas", endungen: "Extensions", teile: "Parts", hinweise: "Hints",
    datei: "The file as a whole", abschnitte: "Comments", nicht_gesehen: "Not seen",
  },
  cancellingPrepare: "Being cancelled. What the provider is preparing for it is still being cleaned up",
  cancelling: "Being cancelled",
  running: "Running",
  phases: {
    vorbereiten: "Being prepared",
    wartet: (place: number): string => `Waiting for a free place; nothing sent yet${place > 0 ? ` (place ${place} in the queue)` : ""}`,
    uebergebenLive: "Handed to the agent, waiting for the model",
    uebergeben: "Handed over. This provider reports only with the finished answer",
    begonnen: "The model is working, no text yet",
    antwort: (section) => `The answer is being written${section === null ? "" : `: ${section}`}`,
    pruefen: "Answer complete, being checked",
  },
  atLine: (line, lines) => `at line ${line} of ${lines}`,
  filesNamed: (n, count, last) => `${n === 1 ? "one file" : `${count} files`} named${last === null ? "" : `, last ${last}`}`,
  chars: (count) => `${count} characters`,
  silence: (duration) => `no message from the agent for ${duration}`,
  elapsed: "elapsed time",
  askCancel: "Cancel? Nothing of this call is stored.",
  yesCancel: "Yes, cancel",
  keepRunning: "Let it run",
  cancel: "Cancel",
  cancelLabel: (label) => `Cancel ${label}`,
  askCancelAll: (n) => `Cancel all ${n} analyses? Nothing of these calls is stored.`,
  yesCancelAll: "Yes, cancel all",
  cancelAll: (n) => `Cancel all ${n}`,
  jobs: {
    triage: () => "Triage",
    overview: () => "Overview of the whole project",
    part: (target) => `Overview of the part “${target}”`,
    synthesis: (target: string): string => { const m = /^#(\d+)\/(\d+)\/(\d+)$/.exec(target); return m ? `Summary, stage ${m[1]}, group ${m[2]} of ${m[3]}` : "Summary"; },
    explain: (target) => `Comment on ${target}`,
    check: (target) => `Question on ${target.includes(",") ? "the check points" : "check point"} ${target}`,
    fix: () => "Work instructions for contradictions",
    sort: (_target) => "Classification of the Markdown files",
    split: (target) => `Split of the guidance${target ? ` (${target})` : ""}`,
    challenge: (target: string) => "Countercheck " + target,
    followup: (target) => { const m = /^kommentar\|(.*)\|[^|]*\|[^|]*$/.exec(target); return m ? `Follow-up question to the comment on ${m[1]}` : "Follow-up question to a finding"; },
  },
  from: (root) => ` (from ${root})`,
  failure: (label, at, error) => `${label}, started at ${at}: ${error ?? "The call failed."}`,
  cancelledSent: (labels) =>
    `Cancelled: ${labels}. Nothing of it is stored; an earlier result stays. What was consumed up to then stays consumed; how much that is and whether the provider stops at once, ainalyxr does not know.`,
  cancelledUnsent: (labels) => `Cancelled before anything was sent: ${labels}.`,
  toolOut: "excluded",
  toolOutBy: (dir) => `excluded with ${dir}`,
  toolNoneScoped: "not excluded, but none of its files in scope",
  toolScoped: (scoped, files) => `in scope: ${scoped} of ${files} files`,
  and: "and",
  toolsLimit: (names) => `The search looks only for ${names}, by fixed marks and without AI.`,
  toolsNone: (limit) => `No analysis tool recognised. ${limit} That does not mean there is none in the directory.`,
  toolsFound: (limit) =>
    `A tool is not the product and is therefore excluded beforehand; with the tick you take it in. ${limit} ` +
    "Results of an analysis, decompiled code and the rebuilt software are not recognised by ainalyxr: exclude those above with the folders.",
  toolsAllOut: (total) => (total === 1 ? "It is excluded" : "All are excluded"),
  toolsNoneOut: "None is excluded",
  toolsSomeOut: (out, notOut) => {
    const count = (n: number) => (n === 1 ? "one" : String(n));
    return `Of these, ${count(out)} ${out === 1 ? "is" : "are"} excluded, ${count(notOut)} not`;
  },
  toolsLine: (total, state) => `Analysis tools recognised: ${total}. ${state}; see “Scope”.`,
};

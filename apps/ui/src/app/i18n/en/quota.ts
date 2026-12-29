/** English texts of the area "quota"; the type makes every German text required here. */
import type { quota as de } from "../de/quota.js";

export const quota: typeof de = {
  windows: { five_hour: "5 hours", seven_day: "Week", seven_day_opus: "Week, Opus only", seven_day_sonnet: "Week, Sonnet only", overage: "Additional usage" },
  today: (time) => time,
  otherDay: (date, time) => `${date}, ${time}`,
  windowOver: (label) => `${label}: reset since`,
  windowNotNamed: (label) => `${label}: share not named`,
  windowLeft: (label, left) => `${label}: ${left}% left`,
  shortUnknown: "Quota: unknown",
  short: (windows) => `Quota: ${windows}`,
  shortTitle: (windows, at) => `Quota: ${windows} (as of ${at})`,
  rejected: "The last call was refused because the quota had been reached.",
  warning: "The client last warned that the quota is running low.",
  overage: "The client last reported usage beyond the quota; it can be billed separately.",
  low: (label, left, resets) => `${label}: ${left === 0 ? "nothing left" : `only ${left}% left`}${resets ? `, renewed from ${resets}` : ""}.`,
  lineNotYetCodex: "Remaining quota: not known yet. ainalyxr asks Codex on “Search again” and after every Codex call.",
  lineNotYet: "Remaining quota: not known yet. Claude names it only with a call.",
  lineSilent: (at) => `Remaining quota: unknown. The last call (${at}) reported nothing about it, for example because it ran through an API key.`,
  lineNoWindow: (at) => `Remaining quota: unknown. The client last (${at}) named no window.`,
  lineResets: (at) => ` (renewed from ${at})`,
  line: (at, windows) =>
    `Remaining quota according to the client, as of ${at}: ${windows}. How much of it this call needs cannot be worked out from tokens.`,
  title: "Quota with Claude",
  notYet: "Not known yet. Claude names it only with a call; without a call it cannot be queried.",
  silent: (at) => `Unknown. The last call (${at}) reported nothing about it. That is so with an API key.`,
  titleCodex: "Quota with Codex",
  notYetCodex: "Not known yet. ainalyxr asks Codex on “Search again” and after every Codex call, without a model call.",
  noteCodex: (at) =>
    `Codex's statement through its app server, asked ${at}, without a model call and without project content. Other use of the same account since then is missing. Codex names windows only by their length; whatever other limits there are, it does not say.`,
  overSince: "reset since the report, new state unknown",
  notNamed: "this version of the client does not name the share",
  left: (left) => `${left}% left`,
  resets: (at) => `renewed from ${at}`,
  noWindow: "The client named no window.",
  note: (at) =>
    `The client's statement, as of ${at}, from the start of the last answer; what that answer consumed can be missing. Other use of the same account since then is missing as well. After a change of account the value holds again only from the next call. Further limits that the client does not name are possible.`,
};

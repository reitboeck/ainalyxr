/** English texts of the area "held"; the type makes every German text required here. */
import type { held as de } from "../de/held.js";

export const held: typeof de = {
  patterns: {
    "private key block": "private key",
    "sk- key": "key that begins with sk-",
    "GitHub token": "GitHub token",
    "AWS access key": "AWS access key",
    "Slack token": "Slack token",
    "JWT": "Possible access credential (JWT)",
    "assigned secret": "assigned password or secret",
  },
  title: (hits, labels) => `Not sent: ${hits === 1 ? "one possible secret" : `${hits} possible secrets`}. Concerned: ${labels}.`,
  sent: (labels, calls, to) =>
    `${labels}: What is sent is what stood in the question before, including these places in plain text, in ${calls === 1 ? "one call" : `${calls} calls`} to ${to}.`,
  place: (file, line, pattern) => `${file}, line ${line}: ${pattern}`,
  patternsOnly: "ainalyxr knows only fixed patterns. Whether these are real secrets is for you to judge; there can be others that match no pattern.",
  answerStored: "The answer can contain such places word for word. It is stored unencrypted on this machine. The result states that it was sent in spite of the hits.",
  onlyThis: (calls) =>
    `The release holds only for ${calls === 1 ? "this call" : "these calls"}, these places and this recipient. Next time ainalyxr stops again.`,
  estimate: (input, output) => `Estimated consumption: ${input} input tokens, ${output} output tokens.`,
  more: (n) => `Show ${n} more`,
  sendAnyway: "Review sending despite possible secrets …",
  close: "Close",
};

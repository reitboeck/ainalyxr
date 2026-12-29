import { answers } from "./answers.js";
import { classification } from "./classification.js";
import { fixes } from "./fixes.js";
import { environment } from "./environment.js";
import { frame } from "./frame.js";
import { notes } from "./notes.js";
import { picture } from "./picture.js";
import { plan } from "./plan.js";
import { prompts } from "./prompts.js";
import { review } from "./review.js";
import { statements } from "./statements.js";
import { sorting } from "./sorting.js";
import { triage } from "./triage.js";
import { misc } from "./misc.js";
import { followups } from "./followups.js";
import type { de } from "../de/index.js";

/** All English texts, by area; the type requires every text German has. */
export const en: typeof de = {
  answers,
  classification,
  environment,
  fixes,
  frame,
  notes,
  picture,
  plan,
  prompts,
  review,
  statements,
  sorting,
  triage,
  misc,
  followups,
};

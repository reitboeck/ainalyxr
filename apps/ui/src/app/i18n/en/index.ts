import { names } from "./names.js";
import { verdictHelp } from "./verdict-help.js";
import { tests } from "./tests.js";
import { interview } from "./interview.js";
import { support } from "./support.js";
import { help } from "./help.js";
import { common } from "./common.js";
import { shell } from "./shell.js";
import { report } from "./report.js";
import { review } from "./review.js";
import { notes } from "./notes.js";
import { frame } from "./frame.js";
import { picture } from "./picture.js";
import { classification } from "./classification.js";
import { start } from "./start.js";
import { overview } from "./overview.js";
import { projects } from "./projects.js";
import { agents } from "./agents.js";
import { held } from "./held.js";
import { quota } from "./quota.js";
import { progress } from "./progress.js";
import { viewer } from "./viewer.js";
import { prompts } from "./prompts.js";
import { layers } from "./layers.js";
import { split } from "./split.js";
import { cycles } from "./cycles.js";
import { compare } from "./compare.js";
import { status } from "./status.js";
import { runs } from "./runs.js";
import { places } from "./places.js";
import { followups } from "./followups.js";
import type { de } from "../de/index.js";

/** All English texts, by area; the type requires every text German has. */
export const en: typeof de = {
  common, names,
  tests, interview, verdictHelp,
  support,
  help,
  shell,
  report,
  review,
  notes,
  frame,
  picture,
  classification,
  start,
  overview,
  projects,
  agents,
  held,
  quota,
  progress,
  viewer,
  prompts,
  layers,
  split,
  cycles,
  compare,
  status,
  runs,
  places,
  followups,
};

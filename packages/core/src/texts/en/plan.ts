/** English texts of the area "plan"; the type makes every German text required here. */
import type { plan as de } from "../de/plan.js";

export const plan: typeof de = {
  restContent: "Files in scope that the plan assigned to no part.",
  invalid: (field: string): string => `The triage answer contains invalid data in “${field}”. The entire answer is discarded.`,
  restNote: "not assigned by the plan",
  tooLarge: "too large for one call, split by path",
};

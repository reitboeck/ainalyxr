/** English texts of the area "answers"; the type makes every German text required here. */
import type { answers as de } from "../de/answers.js";

export const answers: typeof de = {
  badList: (key: string) => `The list “${key}” is missing or malformed. The answer is discarded.`,
  notJson: "The answer is not complete JSON, so it is cut off or in the wrong form. It is discarded.",
};

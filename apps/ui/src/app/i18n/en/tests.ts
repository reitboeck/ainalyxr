import type { tests as de } from "../de/tests.js";

export const tests: typeof de = {
  gaps: "Files in the tested scope were not fully read",
  title: "Test results and evidence", manage: "Review and edit test results", add: "Record test report", edit: "Correct report",
  attach: "Assign test result to a check", replace: "Replace result", retire: "Withdraw result",
  intro: "Record an external test run. ainalyxr runs no tests. The same source can support several points.",
  source: "Source of the test report", state: "Which state was tested?", area: "What was tested?",
  result: "What was the result?", limits: "Limits and cases left untested", outcome: "Outcome", target: "Check point",
  sufficient: "Does this result provide enough evidence for the scope and version tested?", matched: "I have checked the tested state against the open project.",
  coverage: "I reviewed all results. Together they cover the entire requirement for this version.",
  covered: "All required cases are covered", pending: "Confirm whether all required cases were checked.", blocked: "Evidence for the whole check is incomplete",
  missing: "No linked test result", choose: "Please choose", scope: "Relevant files",
  all: "Entire review scope", files: "Selected files", evidence: "Matching test result as evidence, if available",
  current: "Current state", issue: { report: "Report changed", files: "Files or scope changed", gaps: "Reading gaps changed", criterion: "Standard changed" },
  shared: "Changing the source or state requires reassessment of all results of this report.",
  impact: "Changes may require another review of earlier judgements, decisions, clarifications and confirmed fixes.",
  retireHint: "Explain why this result no longer counts. Its text will be removed. ID, version and assessment remain in the history.",
  legacy: "Start from the existing statement", private: "Source, state and your text remain in the working review and project ZIP. The check sheet and PDF show identifiers, versions, assessment and gaps.",
  invalid: "Complete the entry. Only a passing result can be sufficient. Choose a valid scope and confirm the state.",
  allTests: "This check needs a test result for the version under review. All tests must have passed.", reason: "Reason for withdrawal",
  change: "Explain in the result how the previous observation was resolved or replaced. Assess sufficiency again.",
};

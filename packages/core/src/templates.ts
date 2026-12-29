import { challengeText } from "./challenge.js";
import { T } from "./i18n.js";
import { explainText, overviewText, type OverviewSlots } from "./prompts.js";
import { fixText } from "./fixes.js";
import { splitText } from "./statements.js";
import { sortText } from "./sorting.js";
import { checkText } from "./review.js";
import { followUpText } from "./followups.js";
import { synthesisStepNote, synthesisText, triageText } from "./triage.js";

/**
 * The prompts as the app shows them: ainalyxr's fixed text verbatim, and in place of what comes
 * from the project or from earlier answers a placeholder that says what stands there. They are
 * built by the same functions as the prompts that are sent, so the fixed text shown is the
 * fixed text sent. They are not meant to be sent and would not work.
 */

/** A placeholder; the app shows the marks as the edge of something left out. */
export const slot = (what: string): string => `‹${what}›`;

/** Finds the placeholders in a template; the fixed text of a prompt contains no such marks. */
export const SLOT_PATTERN = /‹[^›]*›/g;

export type PromptKey = "triage" | "part" | "synthesis" | "overview" | "explain" | "check" | "fix" | "sort" | "split" | "followup" | "challenge";

export interface PromptTemplate {
  readonly key: PromptKey;
  readonly title: string;
  /** When ainalyxr sends it and what fills its placeholders, one sentence each. */
  readonly when: readonly string[];
  readonly text: string;
  /** Paragraphs that only some calls of this prompt carry, verbatim, each with a line saying when. */
  readonly extras?: readonly { readonly when: string; readonly text: string }[];
}

const overviewSlots = (part: boolean): OverviewSlots => {
  const n = T().prompts.templates.slots;
  return {
    state: slot(n.state),
    count: slot(n.count),
    kinds: slot(n.kinds),
    files: slot(part ? n.filesPart : n.filesScope),
    uses: [`  ${slot(n.uses)}`],
    effects: [`  ${slot(n.effects)}`],
    part: part ? { name: slot(n.partName), index: slot(n.partIndex), total: slot(n.partTotal), others: slot(n.partOthers) } : null,
    guidance: slot(n.guidance),
    code: slot(part ? n.codePart : n.codeScope),
  };
};

/** The templates in the language now set; placeholder names are display text and follow it too. */
export function promptTemplates(): PromptTemplate[] {
  const t = T().prompts.templates;
  const n = t.slots;
  const shown = (key: PromptKey, text: string): PromptTemplate => ({ key, title: t.titles[key], when: [...t.when[key]], text });
  return [
    shown("triage", triageText({
      budget: slot(n.triageBudget),
      state: slot(n.state),
      dirs: slot(n.triageDirs),
      files: slot(n.triageFiles),
      relations: slot(n.triageRelations),
      tools: slot(n.triageTools),
      guidance: slot(n.triageGuidance),
    })),
    shown("part", overviewText(overviewSlots(true))),
    {
      ...shown("synthesis", synthesisText(slot(n.synthesisParts), slot(n.synthesisStep))),
      extras: [
        { when: t.synthesisGroupWhen, text: T().triage.synthesisGroupNote(slot(n.partIndex), slot(n.groupTotal)) },
        { when: t.synthesisJoiningWhen, text: synthesisStepNote({ joining: true }) },
      ],
    },
    shown("overview", overviewText(overviewSlots(false))),
    shown("explain", explainText({
      path: slot(n.explainPath),
      lines: slot(n.count),
      state: slot(n.state),
      uses: slot(n.explainUses),
      usedBy: slot(n.explainUsedBy),
      effects: slot(n.explainEffects),
      claims: `- ${slot(n.explainClaims)}`,
    }, slot(n.explainFile))),
    {
      ...shown("check", checkText({
        state: slot(n.state),
        points: slot(n.checkPoints),
        files: slot(n.filesScope),
        guidance: slot(n.guidance),
        code: slot(n.codeScope),
      })),
      extras: [
        { when: t.checkGroupWhen, text: T().prompts.check.subjectGroup(slot(n.state), slot(n.groupFiles), slot(n.groupName), slot(n.partIndex), slot(n.groupTotal), slot(n.groupOthers)) },
      ],
    },
    shown("fix", fixText({
      state: slot(n.state),
      items: slot(n.fixItems),
      layers: slot(n.fixLayers),
      guidance: slot(n.guidance),
      excerpts: slot(n.fixExcerpts),
    })),
    shown("sort", sortText({ state: slot(n.state), files: slot(n.sortFiles), material: slot(n.sortMaterial) })),
    shown("split", splitText({ state: slot(n.state), files: slot(n.guidanceFiles), guidance: slot(n.guidance) })),
    shown("followup", followUpText({ state: slot(n.state), subject: slot(n.followupSubject), history: slot(n.followupHistory), question: slot(n.followupQuestion), files: slot(n.followupFiles) })),
    shown("challenge", challengeText(slot(n.followupSubject), slot(n.followupFiles))),
  ];
}

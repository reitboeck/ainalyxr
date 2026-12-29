import { T } from "./i18n.js";
import type { Limits, Provider } from "./models.js";
import type { Estimate } from "./types.js";

/**
 * Rough token consumption of a call, known before anything is sent.
 *
 * Input: fitted to 16 calls of 2026-11-27 with claude-opus-5-5 through the local client
 * (decision 9). 14 of them were within 3 percent, the worst 10 percent.
 * The fixed part is what the client itself adds to every call.
 *
 * Output: only one measured call per kind. It is a guess to be replaced by measurement.
 *
 * Effort: those calls ran at "high" (see `isMeasured`). A later measurement with the client's
 * default of 2.1.335 ("medium") gave, for the first look, 23,665 tokens in and 2,204 out (estimated
 * 28,901 and 15,000), and for the overview 94,323 in and 18,808 out (estimated 96,305 and 60,000).
 * The figures here are kept: an estimate that is too high warns, one that is too low would not.
 */
export const INPUT_FIXED = 6300;
export const INPUT_PER_CODE_BYTE = 0.4;
export const INPUT_PER_TEXT_BYTE = 0.55;
/** A numbered line costs its prefix "1234| " on top of the source bytes. */
const NUMBERING_BYTES_PER_LINE = 6;
export const EXPLAIN_OUTPUT_PER_LINE = 84;
export const OVERVIEW_OUTPUT = 60000;

/** What a prompt mostly carries: source code, plain text (structure, guidance), or earlier answers as JSON. */
export type InputMaterial = "code" | "text" | "json";

/**
 * Factors on the input estimate per provider (decision 64). The figures above were fitted
 * to Claude; Codex counts fewer tokens for the same prompt. Measured on 2026-12-05 with 20 calls to
 * GPT-6.2-Astra at the effort "medium" through Codex, on one project (Java and TypeScript), real
 * input against the estimate: code 0.59 to 0.73 (15 calls), structure and guidance 0.55 (1 call),
 * answers as JSON 0.50 to 0.52 (3 calls; about 0.28 tokens per byte where 0.55 is assumed). Each factor is above
 * the highest ratio seen, so that the estimate stays on the high side: too high warns, too low would not.
 * Claude and LM Studio keep factor 1. The estimate of the output is not changed: it is also the
 * room kept free for the answer.
 */
export const INPUT_FACTORS: Readonly<Partial<Record<Provider, Readonly<Record<InputMaterial, number>>>>> = {
  codex: { code: 0.75, text: 0.6, json: 0.6 },
};

export function inputFactor(provider: Provider, material: InputMaterial): number {
  return INPUT_FACTORS[provider]?.[material] ?? 1;
}

/** An estimate as it holds for a provider: the input scaled by its factor, the output as it was. */
export function forProvider(estimate: Estimate, provider: Provider, material: InputMaterial): Estimate {
  const factor = inputFactor(provider, material);
  return factor === 1 ? estimate : { ...estimate, inputTokens: Math.round(estimate.inputTokens * factor) };
}

export function inputTokens(codeBytes: number, codeLines: number, otherBytes: number): number {
  const code = codeBytes + NUMBERING_BYTES_PER_LINE * codeLines;
  return Math.round(INPUT_FIXED + INPUT_PER_CODE_BYTE * code + INPUT_PER_TEXT_BYTE * otherBytes);
}

/** The overview ("Lagebild"): one call over everything in scope. */
export function estimateOverview(codeBytes: number, codeLines: number, otherBytes: number): Estimate {
  return {
    inputTokens: inputTokens(codeBytes, codeLines, otherBytes),
    outputTokens: OVERVIEW_OUTPUT,
    outputBasis: T().misc.measuredOnce,
  };
}

/** Explanations between the lines of one file. */
export function estimateExplain(fileBytes: number, fileLines: number, otherBytes: number): Estimate {
  return {
    inputTokens: inputTokens(fileBytes, fileLines, otherBytes),
    outputTokens: Math.round(EXPLAIN_OUTPUT_PER_LINE * fileLines),
    outputBasis: T().misc.measuredOnce,
  };
}

export type Fit = "fits" | "input_too_large" | "output_too_large";

/** A call that cannot fit must not be started: it would spend budget and fail. */
export function fits(estimate: Estimate, limits: Limits): Fit {
  if (estimate.inputTokens + estimate.outputTokens > limits.context) return "input_too_large";
  if (estimate.outputTokens > limits.output) return "output_too_large";
  return "fits";
}

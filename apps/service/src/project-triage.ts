import { createHash } from "node:crypto";
import { join } from "node:path";
import {
  dirExcluded, guidanceNote, inputTokens, inTool, isRootMarkdown, overviewPrompt, parseAnswer, partBudget,
  planCoverage, planParts, readTriage, readTriageAnswer, relationsOf, ROOT_DIR, triagePrompt,
  type Estimate, type Limits, type Part, type StoredRun, type TriageDir,
} from "@ainalyxr/core";
import type { StoredPlan } from "./model-results.js";
import type { ProjectScope } from "./project-scope.js";
import type { projectFacts } from "./project-facts.js";
import { capped, type ProjectGuidance } from "./project-guidance.js";
import { publish, storedResult } from "./project-storage.js";
import { S } from "./texts/index.js";

const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const TRIAGE_GUIDANCE_BYTES = 24_000;
const TRIAGE_OUTPUT = 15_000;
const MAX_DIRS = 500;
const MAX_RELATIONS = 80;
const buildFiles = new Set(["pom.xml", "package.json", "build.gradle", "build.gradle.kts", "pyproject.toml", "Cargo.toml", "go.mod", "requirements.txt"]);

export function excerptHash(text: string | undefined) {
  return text === undefined ? undefined : sha(capped(text, TRIAGE_GUIDANCE_BYTES));
}

export function readPlan(dir: string) {
  return storedResult<StoredPlan>(dir, "plan.json");
}

/** Called inside the same project lock as the comparison and possible application of the plan. */
export async function publishPlan(dir: string, material: ReturnType<ProjectTriage["material"]>, text: string, run: StoredRun, deferred: boolean) {
  const answer = parseAnswer(text);
  const read = readTriageAnswer(answer);
  if (!read.areas.length && !read.parts.length) throw new Error(S().project.noPlan);
  const excerpts = Object.fromEntries(material.guidance.map(({ path, text }) => [path, sha(text)]));
  const plan: StoredPlan = { answer, context: material.context, excerpts, omittedBuilds: material.omittedBuilds, deferred, run, state: material.state };
  await publish(join(dir, "plan.json"), JSON.stringify(plan));
  return read;
}

export class ProjectTriage {
  constructor(
    private readonly root: string,
    private readonly selection: ProjectScope,
    private readonly state: string,
  ) {}

  /** Structure plus selected guidance and build texts. Ordinary source files are listed only. */
  material(limits: Limits) {
    const dirs = new Map<string, { files: number; bytes: number; lines: number; ext: Map<string, number> }>();
    // A recognised tool that is out of scope is not laid before the model as part of the
    // project; one line says that it is there. One the user took back in is listed as usual.
    const { files, listed, toolsOut: out, texts, guide, basis } = this.selection;
    const tools = out.map((tool) => S().project.toolLine(tool.paths, tool.what, files.filter((f) => inTool(f.path, tool)).length));
    for (const file of listed) {
      const parts = file.path.split("/");
      for (let depth = 0; depth < Math.min(parts.length, 5); depth++) {
        const dir = parts.slice(0, depth).join("/");
        const d = dirs.get(dir) ?? { files: 0, bytes: 0, lines: 0, ext: new Map<string, number>() };
        d.files += 1;
        d.bytes += file.bytes;
        d.lines += file.lines;
        const ext = file.ext || S().project.noExtension;
        d.ext.set(ext, (d.ext.get(ext) ?? 0) + 1);
        dirs.set(dir, d);
      }
    }
    const dirRows: TriageDir[] = [...dirs.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(0, MAX_DIRS).map(([path, d]) => ({
      path, files: d.files, bytes: d.bytes, lines: d.lines,
      extensions: [...d.ext.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([e, n]) => `${e} ${n}`).join(", "),
    }));
    const sources = listed.filter((f) => f.kind === "code");
    const known = new Set(sources.map((f) => f.path));
    const between = new Map<string, number>();
    const area = (path: string) => path.split("/").slice(0, -1).slice(0, 4).join("/") || ROOT_DIR;
    for (const file of sources) {
      for (const r of relationsOf(file.path, file.language, texts.get(file.path) ?? "", known)) {
        if (area(r.from) !== area(r.to)) between.set(`${area(r.from)} -> ${area(r.to)}`, (between.get(`${area(r.from)} -> ${area(r.to)}`) ?? 0) + 1);
      }
    }
    // Keep folder statistics, but respect the effective folder rule for every build excerpt.
    const guidance: { path: string; text: string }[] = [];
    const excerpts: { path: string; kind: "guidance" | "build"; cut: boolean }[] = [];
    const omittedBuilds: string[] = [];
    for (const { path, kind } of listed) {
      const text = texts.get(path);
      if (text === undefined) continue;
      if (!guide.has(path)) {
        const segments = path.split("/");
        if (kind === "guidance" || isRootMarkdown(path) || segments.length > 3 || !buildFiles.has(segments.at(-1)!)) continue;
        if (dirExcluded(path, this.selection.scope)) {
          omittedBuilds.push(path);
          continue;
        }
      }
      const excerpt = capped(text, TRIAGE_GUIDANCE_BYTES);
      guidance.push({ path, text: excerpt });
      excerpts.push({ path, kind: guide.has(path) ? "guidance" : "build", cut: excerpt !== text });
    }
    const notes = [guidanceNote(basis)];
    if (omittedBuilds.length) notes.push(S().project.omittedBuilds(omittedBuilds.join("\n")));
    // Bytes of numbered source one part may hold, derived from the token budget.
    const partBudgetBytes = Math.round((partBudget(limits) - 40_000) / 0.4 / 1000) * 1000;
    // Compare the material actually shown, including limits on lists and excerpts.
    // The repository label and the model's part budget are not project structure.
    const material = {
      dirs: dirRows, files: sources.slice(0, 1500).map((f) => `${f.path} (${f.lines})`), filesCutOff: sources.length > 1500,
      tools, guidance, guidanceNote: notes.filter(Boolean).join("\n\n"), relations: [...between.entries()].sort((a, b) => b[1] - a[1]).slice(0, MAX_RELATIONS).map(([k, n]) => `${k}: ${n}`),
      dirsCutOff: Math.max(0, dirs.size - MAX_DIRS), relationsCutOff: Math.max(0, between.size - MAX_RELATIONS),
    };
    const context = sha(JSON.stringify(material));
    const prompt = triagePrompt({ ...material, state: this.state, partBudgetBytes });
    const estimate: Estimate = { inputTokens: inputTokens(0, 0, Buffer.byteLength(prompt, "utf8")), outputTokens: TRIAGE_OUTPUT, outputBasis: S().project.estimated };
    const token = sha(JSON.stringify([this.root, this.state, this.selection.scope, context, excerpts]));
    return { prompt, guidance, excerpts, omittedBuilds, estimate, context, token, state: this.state };
  }

  compare(plan: StoredPlan, context: string) {
    const validity = !plan.context ? "unbelegt" as const : plan.context === context ? "aktuell" as const : "veraltet" as const;
    // A confirmation applies only to the plan and project material the user saw.
    const token = sha(JSON.stringify([this.root, this.selection.scope, plan, context]));
    return { validity, token, confirmation: validity === "aktuell" ? null : token };
  }

  async plannedParts(dir: string, sharedBytes: number, limits: Limits): Promise<{ plan: StoredPlan | null; parts: Part[] }> {
    const plan = await readPlan(dir);
    const parts = plan ? planParts(this.selection.code, readTriage(plan.answer).parts, sharedBytes, limits) : [];
    return { plan, parts };
  }

  summary(plan: StoredPlan, context: string) {
    const triage = readTriage(plan.answer);
    const { files, scope, basis, toolsOut } = this.selection;
    const proposal = plan.deferred ? this.selection.proposal(triage) : null;
    return {
      ...this.compare(plan, context),
      project: triage.project, areas: triage.areas, hints: triage.hints, unseen: triage.unseen, run: plan.run, state: plan.state,
      omittedBuilds: plan.omittedBuilds ?? [],
      deferred: !!proposal && this.selection.wouldChange(proposal),
      ...planCoverage(files, triage, scope, basis, toolsOut),
    };
  }

  partPrompt(part: Part, all: readonly Part[], standard: ProjectGuidance, facts: ReturnType<typeof projectFacts>) {
    const guidance = standard.files();
    const code = part.files.map((entry) => ({ entry, text: this.selection.texts.get(entry.path) ?? "" }));
    const inside = new Set(part.files.map((f) => f.path));
    const prompt = overviewPrompt({
      state: this.state, allFiles: this.selection.files, guidance, guidanceNote: standard.note(), code,
      relations: facts.relations.filter((r) => inside.has(r.from)), effects: facts.effects.filter((e) => inside.has(e.file)),
      ...(all.length > 1 ? { part: { name: part.name, index: all.indexOf(part) + 1, total: all.length, others: all.filter((p) => p !== part).map((p) => `${p.name} (${p.content})`) } } : {}),
    });
    return { prompt, files: [...guidance, ...code] };
  }
}

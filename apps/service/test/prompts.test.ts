import { describe, expect, it } from "vitest";
import { Application } from "../src/application.js";

describe("the prompts shown in the app", () => {
  it("are served without an open project and hold placeholders, not material", async () => {
    const app = await Application.create({ AINALYXR_DATA: "/nonexistent/ainalyxr-prompts-test", PATH: "", AINALYXR_LMSTUDIO: "http://127.0.0.1:9" });
    const shown = (await app.call("GET", "/api/prompts", new URLSearchParams(), {})) as { key: string; title: string; when: string[]; text: string }[];
    expect(shown.map((p) => p.key)).toEqual(["triage", "part", "synthesis", "overview", "explain", "check", "fix", "sort", "split", "followup", "challenge"]);
    for (const p of shown) expect(p.text).toMatch(/‹[^›]+›/);
  });
});

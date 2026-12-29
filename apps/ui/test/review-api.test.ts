import { afterEach, describe, expect, it, vi } from "vitest";
import { queryReview, readReview } from "../src/app/api.js";

afterEach(() => vi.unstubAllGlobals());

describe("review requests in the web host", () => {
  it("preserves the cycle and all selected files, including repeated parameters", async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ made: "now" }));
    vi.stubGlobal("fetch", fetch);
    const query = new URLSearchParams([["cycle", "A+B"], ["file", "a & b.ts"], ["file", "c.ts"]]);
    expect((await readReview("/api/report", query)).made).toBe("now");
    expect(fetch).toHaveBeenCalledWith("/api/report?cycle=A%2BB&file=a+%26+b.ts&file=c.ts",
      { method: "GET", credentials: "same-origin" });
  });

  it("returns null for a closed project and omits the empty query", async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json(null));
    vi.stubGlobal("fetch", fetch);
    expect(await readReview("/api/project", new URLSearchParams())).toBeNull();
    expect(fetch).toHaveBeenCalledWith("/api/project", { method: "GET", credentials: "same-origin" });
  });

  it("posts the comparison token and row as JSON and passes on the service error", async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ error: "expired" }, { status: 409 }));
    vi.stubGlobal("fetch", fetch);
    const body = { token: "earlier", file: 0 };
    await expect(queryReview("/api/compare/file", body)).rejects.toThrow("expired");
    expect(fetch).toHaveBeenCalledWith("/api/compare/file", {
      method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
    });
  });
});

import { chmod, mkdir, mkdtemp, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PDF_OPTIONS, readProjectId, readRequest, reportName } from "../src/contract.js";
import { allowedPermission, assetPath, entryUrl, isOwnPage, staysInside, webPreferences } from "../src/security.js";
import { askShell, joinPaths, readMarked } from "../src/shell-path.js";
import { suggestedPath } from "../src/save.js";

describe("what the window may do", () => {
  it("has no Node, no webview and a sandbox", () => {
    const p = webPreferences("/x/preload.cjs");
    expect([p.sandbox, p.contextIsolation, p.webSecurity]).toEqual([true, true, true]);
    expect([p.nodeIntegration, p.nodeIntegrationInWorker, p.nodeIntegrationInSubFrames, p.webviewTag, p.spellcheck]).toEqual([false, false, false, false, false]);
  });
  it("reaches nothing outside the app", () => {
    for (const url of [entryUrl, "ainalyxr://app/main.js", "data:font/ttf;base64,AA", "blob:ainalyxr://app/123"]) expect(staysInside(url)).toBe(true);
    for (const url of ["https://example.org", "http://127.0.0.1:4310/", "file:///etc/passwd", "ainalyxr://anders/x", "blob:https://example.org/1", "ws://127.0.0.1", "kein url"]) expect(staysInside(url)).toBe(false);
  });
  it("gets files of the interface only", () => {
    const root = resolve("/ui");
    expect(assetPath(root, "ainalyxr://app/")).toBe(join(root, "index.html"));
    expect(assetPath(root, "ainalyxr://app/monaco/editor.main.css")).toBe(join(root, "monaco/editor.main.css"));
    for (const url of ["ainalyxr://app/..%2f..%2fetc/passwd", "ainalyxr://app/%2e%2e%2fgeheim", "ainalyxr://app/a%00b", "ainalyxr://app/%", "ainalyxr://fremd/index.html", "https://app/index.html"]) expect(assetPath(root, url)).toBeNull();
    // The URL itself already folds plain dots away.
    expect(assetPath(root, "ainalyxr://app/../../x")).toBe(join(root, "x"));
  });
  it("is heard only from the app's own page in the main frame", () => {
    expect(isOwnPage({ url: entryUrl, parent: null })).toBe(true);
    expect(isOwnPage({ url: `${entryUrl}#x`, parent: null })).toBe(true);
    for (const frame of [null, { url: entryUrl, parent: {} }, { url: "https://example.org", parent: null }, { url: `${entryUrl}.example.org`, parent: null }]) expect(isOwnPage(frame)).toBe(false);
  });
  it("gets no permission except copying", () => {
    expect(allowedPermission("clipboard-sanitized-write")).toBe(true);
    for (const p of ["clipboard-read", "media", "geolocation", "notifications", "openExternal", "fileSystem"]) expect(allowedPermission(p)).toBe(false);
  });
  it("passes well-formed requests on and nothing else", () => {
    expect(readRequest({ method: "GET", path: "/api/project" })).toEqual({ method: "GET", path: "/api/project", body: null });
    expect(readRequest({ method: "POST", path: "/api/open", body: { path: "/x" } })?.body).toEqual({ path: "/x" });
    for (const bad of [null, "x", {}, { method: "PUT", path: "/api/x" }, { method: "GET", path: "http://x/api/" }, { method: "GET", path: "/api/" + "x".repeat(9000) },
      { method: "POST", path: "/api/x", body: [] }, { method: "POST", path: "/api/x", body: "x" }, { method: "POST", path: "/api/x", body: { a: "x".repeat(1_000_001) } }]) expect(readRequest(bad)).toBeNull();
  });
});

describe("a report saved as PDF", () => {
  it("is offered under the project's folder and the day, with nothing that could leave the folder it is saved to", () => {
    expect(reportName("/Users/a/mein projekt", "2026-12-04")).toBe("ainalyxr-bericht-mein_projekt-2026-12-04.pdf");
    expect(reportName("C:\\work\\demo\\", "2026-12-04")).toBe("ainalyxr-bericht-demo-2026-12-04.pdf");
    // Only the last piece of the path is taken, and it holds no separator.
    expect(reportName("/x/../..", "2026-12-04")).toBe("ainalyxr-bericht-..-2026-12-04.pdf");
    expect(reportName(null, "2026-12-04")).toBe("ainalyxr-bericht-projekt-2026-12-04.pdf");
  });

  it("has a footer of fixed text: nothing of the project is put into the HTML the print engine renders", () => {
    expect(PDF_OPTIONS.footerTemplate).not.toMatch(/\$\{|\{\{/);
    expect(PDF_OPTIONS.footerTemplate).toContain("Zwischenstand ohne Urteil");
  });
});

describe("what the window may name for an export", () => {
  it.each(["ainalyxr-bericht-Entwurf.pdf", "ainalyxr-Entwurf.zip"])("offers %s even without a Documents folder", (name) => {
    expect(suggestedPath(name, () => { throw new Error("Failed to get 'documents' path"); })).toBe(name);
    const dir = join(tmpdir(), "Eigene Dokumente");
    expect(suggestedPath(name, () => dir)).toBe(join(dir, name));
  });
  it("is the key of a stored project and nothing else, least of all a path", () => {
    expect(readProjectId("be9d6eb716955768")).toBe("be9d6eb716955768");
    for (const bad of ["../be9d6eb716955768", "/etc/passwd", "BE9D6EB716955768", "be9d6eb71695576", 7, null]) expect(readProjectId(bad)).toBeNull();
  });
});

describe.runIf(process.platform !== "win32")("search path of an app started from the Dock", () => {
  let root = "";
  beforeAll(async () => { root = await realpath(await mkdtemp(join(tmpdir(), "ainalyxr-path-"))); });
  afterAll(async () => { await rm(root, { recursive: true, force: true }); });

  const shellScript = async (name: string, body: string) => {
    const path = join(root, name);
    await writeFile(path, `#!/bin/sh\n${body}\n`);
    await chmod(path, 0o755);
    return path;
  };

  it("takes the path out of what a shell prints around it", () => {
    expect(readMarked("Willkommen!\n__ainalyxr_path__/a:/b__ainalyxr_path__\nTschüss")).toEqual(["/a", "/b"]);
    expect(readMarked("__ainalyxr_path__:relativ:.:/a__ainalyxr_path__")).toEqual(["/a"]);
    expect(readMarked("nichts")).toEqual([]);
  });
  it("asks the shell like a new terminal would and survives one that fails or hangs", async () => {
    const good = await shellScript("good", 'echo "Hallo"; PATH=/von/der/shell; eval "$2"');
    expect(await askShell(good, root)).toEqual(["/von/der/shell"]);
    expect(await askShell(await shellScript("bad", "exit 3"), root)).toEqual([]);
    expect(await askShell(await shellScript("slow", "exec sleep 30"), root, 300)).toEqual([]);
    expect(await askShell(join(root, "gibt-es-nicht"), root)).toEqual([]);
  });
  it("asks in the folder it is given, not where the app was started", async () => {
    expect(await askShell(await shellScript("where", 'PATH="$(pwd -P)"; eval "$2"'), root)).toEqual([await realpath(root)]);
    expect(await realpath(root)).not.toBe(process.cwd());
  });
  it("keeps real folders only, each once, in order", async () => {
    await mkdir(join(root, "node-24/bin"), { recursive: true });
    await mkdir(join(root, "andere"));
    await symlink(join(root, "node-24"), join(root, "sitzung_4711"));
    expect(await joinPaths([join(root, "sitzung_4711/bin"), join(root, "weg")], [join(root, "node-24/bin"), join(root, "andere")]))
      .toBe([join(root, "node-24/bin"), join(root, "andere")].join(delimiter));
  });
});

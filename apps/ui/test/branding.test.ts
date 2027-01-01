import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const icon = readFileSync(new URL("../../desktop/assets/branding/icon.svg", import.meta.url), "utf8");

describe("the branding in the interface", () => {
  it("provides distinct light and dark PNGs that fit the same wordmark frame", () => {
    const light = readFileSync(new URL("../../../docs/branding/logo.png", import.meta.url));
    const dark = readFileSync(new URL("../../../docs/branding/logo-dark.png", import.meta.url));
    expect(light.equals(dark)).toBe(false);
    for (const png of [light, dark]) {
      // PNG signature and the width and height in the IHDR chunk.
      expect(png.toString("hex", 0, 8)).toBe("89504e470d0a1a0a");
      expect(png.readUInt32BE(16) * 130).toBe(png.readUInt32BE(20) * 389);
    }
  });

  it("keeps the desktop icon as the browser favicon", () => {
    expect(readFileSync(new URL("../src/icon.svg", import.meta.url), "utf8")).toBe(icon);
    expect(readFileSync(new URL("../src/index.html", import.meta.url), "utf8")).toContain('href="icon.svg"');
  });
});

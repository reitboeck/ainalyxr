import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const icon = readFileSync(new URL("../../desktop/assets/branding/icon.svg", import.meta.url), "utf8");
const ui = (name: string): string => readFileSync(new URL(`../src/${name}`, import.meta.url), "utf8");

describe("the branding in the interface", () => {
  it("serves the desktop icon unchanged", () => {
    expect(ui("icon.svg")).toBe(icon);
  });

  it("uses the same icon on the start page, in About and on the report cover", () => {
    const component = ui("app/logo.component.ts");
    const drawing = (svg: string) => svg.slice(svg.indexOf("<rect"), svg.indexOf("</svg>")).replace(/>\s+</g, "><").trim();
    expect(component).toContain('role="img" aria-label="ainalyxr"');
    expect(component).toContain('viewBox="0 0 112 112"');
    expect(drawing(component)).toBe(drawing(icon));
    expect(ui("app/app.component.html").match(/<av-logo\b/g)).toHaveLength(2);
    expect(ui("app/report.component.ts")).toContain("<av-logo");
  });
});

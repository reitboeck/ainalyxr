import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_LAYOUT, menuWindow, shown } from "../src/app/layout.js";

// The desktop's View menu names every window of the page; the page shows the one named and
// never closes one that way. Both sides use the same ids, held together here.

const contract = readFileSync(new URL("../../desktop/src/contract.ts", import.meta.url), "utf8");
const sent = [...contract.matchAll(/"(win:[a-z]+:[a-z]+)"/g)].map((m) => m[1] ?? "");

describe("the windows in the View menu", () => {
  it("names all nine windows, and the page understands each", () => {
    expect(sent.map((item) => menuWindow(item))).toEqual([
      { side: "left", win: "files" }, { side: "left", win: "scope" }, { side: "left", win: "outline" },
      { side: "right", win: "about" }, { side: "right", win: "map" }, { side: "right", win: "follow" },
      { side: "bottom", win: "jobs" }, { side: "bottom", win: "msgs" }, { side: "bottom", win: "breaks" },
    ]);
    expect([menuWindow("projects"), menuWindow("win:left:map"), menuWindow("win:top:files"), menuWindow("win:bottom")]).toEqual([null, null, null, null]);
  });

  it("shows the window asked for, also on a side the user had closed, and leaves an open one open", () => {
    const closed = { ...DEFAULT_LAYOUT, right: null, rightClosed: true, bottom: null };
    expect(shown(closed, "right", "follow")).toMatchObject({ right: "follow", rightClosed: false });
    expect(shown(closed, "bottom", "jobs")).toMatchObject({ bottom: "jobs" });
    expect(shown({ ...closed, bottom: "jobs" }, "bottom", "jobs")).toMatchObject({ bottom: "jobs" });
  });
});

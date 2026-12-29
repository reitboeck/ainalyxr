import { afterEach, describe, expect, it } from "vitest";
import {
  anchorKey, commentSubject, emptyFollowUps, findingSubject, FOLLOWUP_HISTORY, FOLLOWUP_QUESTION_MAX, followUpPrompt, followUpView, historyAt,
  readAnchor, readFollowUpAnswer, readFollowUps, readQuestion, setLanguage, withFollowUp, type FollowUpAnchor, type StoredFollowUp, type StoredFollowUps,
} from "../src/index.js";

/** Follow-up questions to a comment or a finding (decision 91): the pure part, without files or a model. */

const whole: FollowUpAnchor = { kind: "kommentar", path: "a.py", part: "ganz", index: null };
const finding: FollowUpAnchor = { kind: "befund", finding: "f1" };
const comment = { sha256: "c".repeat(64), at: "2026-12-07T09:00:00.000Z" };
const item = (anchor: FollowUpAnchor, question: string, extra: Partial<StoredFollowUp> = {}): Omit<StoredFollowUp, "id"> => ({
  anchor, question, answer: { text: `Zu ${question}.`, places: [], unseen: [] }, at: "2026-12-07T10:00:00.000Z",
  files: { "a.py": "a".repeat(64) }, run: null, ...(anchor.kind === "kommentar" ? { comment } : {}), ...extra,
});
const answer = {
  datei: { zweck: "Gleicht ab.", rolle: "Kern", kernpunkte: ["liest", " "], hinsehen: [{ zeile: 2, worauf: "offene Datei" }] },
  abschnitte: [{ zeilen: "1-2", titel: "Klasse", erklaerung: "Eine Klasse." }],
};

afterEach(() => setLanguage("de"));

describe("the place a question is asked at", () => {
  it("is read only in a known form, by its place and never by wording", () => {
    expect(readAnchor(whole)).toEqual(whole);
    expect(readAnchor({ ...whole, index: undefined })).toEqual(whole);
    expect(readAnchor({ ...whole, index: 0 })).toBeNull();
    expect(readAnchor({ kind: "kommentar", path: "a.py", part: "abschnitt", index: 1 })).not.toBeNull();
    expect(readAnchor({ kind: "kommentar", path: "a.py", part: "hinweis", index: null })).toBeNull();
    expect(readAnchor({ kind: "kommentar", path: "a.py", part: "abschnitt", index: -1 })).toBeNull();
    expect(readAnchor({ kind: "kommentar", path: " ", part: "ganz", index: null })).toBeNull();
    expect(readAnchor({ kind: "befund", finding: "" })).toBeNull();
    expect(readAnchor({ kind: "befund", title: "Offene Datei" })).toBeNull();
    expect(readAnchor("befund|f1")).toBeNull();
  });

  it("has a key that tells the parts of a comment and its findings apart", () => {
    expect(anchorKey(whole)).toBe("kommentar|a.py|ganz|");
    expect(anchorKey({ kind: "kommentar", path: "a.py", part: "hinweis", index: 0 })).toBe("kommentar|a.py|hinweis|0");
    expect(anchorKey({ kind: "kommentar", path: "a.py", part: "abschnitt", index: 0 })).not.toBe(anchorKey({ kind: "kommentar", path: "a.py", part: "hinweis", index: 0 }));
    expect(anchorKey(finding)).toBe("befund|f1");
  });
});

describe("the question", () => {
  it("is taken trimmed, and refused when empty or too long, never cut", () => {
    expect(readQuestion("  Warum?  ")).toBe("Warum?");
    expect(() => readQuestion(" ")).toThrow(/leer/);
    expect(() => readQuestion(42)).toThrow(/leer/);
    expect(readQuestion("x".repeat(FOLLOWUP_QUESTION_MAX))).toHaveLength(FOLLOWUP_QUESTION_MAX);
    expect(() => readQuestion("x".repeat(FOLLOWUP_QUESTION_MAX + 1))).toThrow(/2000/);
  });
});

describe("what is asked about", () => {
  it("is the comment as a whole, one section or one hint, marked as a statement of an AI", () => {
    const all = commentSubject("a.py", answer, "ganz", null)!;
    expect(all[0]).toMatch(/Aussage einer KI, nicht geprüft/);
    expect(all).toEqual(expect.arrayContaining(["Zweck: Gleicht ab.", "Rolle: Kern", "- liest", "- Zeile 2: offene Datei"]));
    expect(all).not.toContain("- ");
    expect(commentSubject("a.py", answer, "abschnitt", 0)!.join("\n")).toContain("Zeile 1-2 „Klasse“: Eine Klasse.");
    expect(commentSubject("a.py", answer, "hinweis", 0)!.join("\n")).toContain("an Zeile 2 genauer hinzusehen: offene Datei");
  });

  it("keeps hint positions even when a previous entry is malformed", () => {
    const mixed = { datei: { hinsehen: [null, ...answer.datei.hinsehen] } };
    expect(commentSubject("a.py", mixed, "hinweis", 0)).toBeNull();
    expect(commentSubject("a.py", mixed, "hinweis", 1)?.join(" ")).toContain("offene Datei");
  });

  it("is nothing when the comment has no such part", () => {
    expect(commentSubject("a.py", answer, "abschnitt", 1)).toBeNull();
    expect(commentSubject("a.py", answer, "hinweis", 3)).toBeNull();
    expect(commentSubject("a.py", answer, "abschnitt", null)).toBeNull();
    expect(commentSubject("a.py", null, "hinweis", 0)).toBeNull();
  });

  it("is a finding with its point, what met means, and its places with what their check found", () => {
    const lines = findingSubject({ id: "DF2", question: "Verlässt ein Geheimnis den Weg?", met: "Nie." }, {
      n: 3, text: "Der Schlüssel steht im Log.", places: [{ path: "a.py", lines: [2, 2], quote: "log(key)", status: "ok" }, { path: "a.py", lines: null, quote: "", status: "malformed" }],
    });
    expect(lines.slice(0, 3)).toEqual(["Prüfpunkt DF2: Verlässt ein Geheimnis den Weg?", "Erfüllt heißt: Nie.", "Befund B3 (Aussage einer KI, nicht geprüft): Der Schlüssel steht im Log."]);
    expect(lines[4]).toMatch(/^- a\.py Zeile 2: „log\(key\)“ – /);
    expect(lines[5]).toMatch(/^- a\.py Zeile \?: /);
    expect(findingSubject({ id: "DF2", question: "q", met: "m" }, { n: 1, text: "t", places: [] }).at(-1)).toBe("Der Befund nennt keine Fundstelle.");
  });
});

describe("earlier questions at the same place", () => {
  it("go along, the latest of them, and how many older ones stay behind is said", () => {
    let stored: StoredFollowUps = emptyFollowUps();
    for (let i = 1; i <= FOLLOWUP_HISTORY + 2; i++) stored = withFollowUp(stored, item(whole, `F${i}`));
    stored = withFollowUp(stored, item(finding, "Befund?"));
    stored = withFollowUp(stored, item({ ...whole, path: "b.py" }, "Andere Datei?"));
    const at = historyAt(stored, whole, comment);
    expect(at.sent.map((x) => x.question)).toEqual(["F3", "F4", "F5", "F6", "F7", "F8"]);
    expect(at.omitted).toBe(2);
    expect(historyAt(stored, finding).sent.map((x) => x.id)).toEqual([`r${FOLLOWUP_HISTORY + 3}`]);
  });

  it("belong to the comment they were asked at, not to a later one of the same file", () => {
    const stored = withFollowUp(emptyFollowUps(), item(whole, "Alt?"));
    expect(historyAt(stored, whole, { ...comment, at: "2026-12-08T09:00:00.000Z" }).sent).toEqual([]);
    expect(historyAt(stored, whole, comment).sent).toHaveLength(1);
  });

  it("stand in the prompt as unchecked statements of an AI", () => {
    const stored = withFollowUp(emptyFollowUps(), item(whole, "Alt?"));
    const prompt = followUpPrompt({ state: "abc", subject: ["S"], question: "Neu?", files: [], history: { sent: stored.items, omitted: 1 } });
    expect(prompt).toContain("Antwort einer KI (nicht geprüft): Zu Alt?.");
    expect(prompt).toContain("(Eine ältere Rückfrage geht nicht mit.)");
    expect(prompt).toContain("(Es gehen keine Dateien mit.)");
    expect(followUpPrompt({ state: "abc", subject: ["S"], question: "Neu?", files: [], history: { sent: [], omitted: 0 } })).toMatch(/# Bisherige Rückfragen an dieser Stelle\n\nkeine\n/);
  });
});

describe("the stored follow-ups", () => {
  it("are read whole or refused whole", () => {
    const stored = withFollowUp(emptyFollowUps(), item(whole, "Warum?"));
    expect(() => readFollowUps(null)).toThrow(/nicht lesbar/);
    expect(() => readFollowUps({ ...stored, nextId: 1 })).toThrow(/nextId/);
    const first = stored.items[0]!;
    for (const place of [null, { path: "a.py", quote: "", lines: [1], status: "ok" }]) {
      const bad = { ...first, answer: { ...first.answer, places: [place] } };
      expect(() => readFollowUps({ ...stored, items: [bad] })).toThrow(/nicht lesbar/);
    }
    expect(readFollowUps(undefined)).toEqual(emptyFollowUps());
    expect(readFollowUps(JSON.parse(JSON.stringify(stored)))).toEqual(stored);
    expect(() => readFollowUps({ items: {} , nextId: 1 })).toThrow(/nicht lesbar/);
    expect(() => readFollowUps({ ...stored, items: [...stored.items, stored.items[0]] })).toThrow(/nicht lesbar \(2\)/);
    expect(() => readFollowUps({ ...stored, items: [{ ...stored.items[0], anchor: { kind: "befund" } }] })).toThrow(/nicht lesbar \(1\)/);
    // A question at a comment carries the comment it was asked at; one at a finding does not.
    expect(() => readFollowUps({ ...stored, items: [{ ...stored.items[0], comment: undefined }] })).toThrow(/nicht lesbar/);
    expect(() => readFollowUps({ ...stored, items: [{ ...stored.items[0], anchor: finding }] })).toThrow(/nicht lesbar/);
  });
});

describe("the answer", () => {
  const texts = new Map([["a.py", "class A:\n    log(key)\n"]]);

  it("refuses a partly malformed list instead of dropping entries", () => {
    expect(() => readFollowUpAnswer({ antwort: "Ja.", fundstellen: [], nicht_gesehen: ["Laufzeit", " ", 3] }, texts)).toThrow();
    expect(() => readFollowUpAnswer({ antwort: "Ja.", fundstellen: null, nicht_gesehen: [] }, texts)).toThrow();
  });

  it("is kept with each cited place checked against the files that were sent", () => {
    const a = readFollowUpAnswer({
      antwort: " Ja. ", nicht_gesehen: ["Laufzeit"],
      fundstellen: [{ datei: "a.py", zeilen: "2", zitat: "log(key)" }, { datei: "a.py", zeilen: "1", zitat: "log(key)" }, { datei: "b.py", zeilen: "1", zitat: "x" }, { datei: "a.py", zeilen: "9", zitat: "x" }],
    }, texts);
    expect(a.text).toBe("Ja.");
    expect(a.unseen).toEqual(["Laufzeit"]);
    expect(a.places.map((p) => p.status)).toEqual(["ok", "quote_within_5_lines", "bad_file", "bad_lines"]);
    expect(a.places[1]).toMatchObject({ lines: [1, 1], found: [2, 2] });
    expect(a.places[3]).toMatchObject({ fileLines: 2 });
  });

  it("is refused whole without an answer to the question or with too many places", () => {
    expect(() => readFollowUpAnswer({ antwort: " ", fundstellen: [] }, texts)).toThrow(/keine Antwort/);
    expect(() => readFollowUpAnswer(null, texts)).toThrow(/keine Antwort/);
    expect(() => readFollowUpAnswer({ antwort: "Ja.", fundstellen: Array(13).fill({ datei: "a.py", zeilen: "1", zitat: "class" }) }, texts)).toThrow(/mehr als 12/);
  });
});

describe("a follow-up as shown", () => {
  it("names the files that changed since, and whether it was asked at an earlier comment", () => {
    const stored = withFollowUp(withFollowUp(emptyFollowUps(), item(whole, "Warum?")), item(finding, "Wirklich?"));
    const now = new Map([["a.py", "b".repeat(64)]]);
    const [atComment, atFinding] = stored.items;
    expect(followUpView(atComment!, new Map([["a.py", "a".repeat(64)]]), () => comment)).toMatchObject({ key: "kommentar|a.py|ganz|", stale: [], earlier: false });
    expect(followUpView(atComment!, now, () => comment)).toMatchObject({ stale: ["a.py"], earlier: false });
    expect(followUpView(atComment!, now, () => ({ ...comment, at: "2026-12-08T09:00:00.000Z" })).earlier).toBe(true);
    expect(followUpView(atComment!, now, () => null).earlier).toBe(true);
    expect(followUpView(atFinding!, new Map(), () => null)).toMatchObject({ stale: ["a.py"], earlier: false });
  });
});

describe("in English", () => {
  it("asks the same, with the keys of the form unchanged", () => {
    setLanguage("en");
    const prompt = followUpPrompt({ state: "abc", subject: ["S"], question: "Why?", files: [], history: { sent: [], omitted: 0 } });
    expect(prompt).toContain("asks a follow-up question about a statement");
    for (const key of ['"antwort"', '"fundstellen"', '"nicht_gesehen"']) expect(prompt).toContain(key);
    expect(() => readQuestion("")).toThrow(/empty/i);
  });
});

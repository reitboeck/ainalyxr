/**
 * Monaco as a viewer. Only reading features are registered: no completion, no rename,
 * no formatting, no edit commands. The editor itself is created read-only.
 */
import { editor } from "monaco-editor/editor";
import "monaco-editor/features/codeEditor/register";
import "monaco-editor/features/find/register";
import "monaco-editor/features/folding/register";
import "monaco-editor/features/gotoLine/register";
import "monaco-editor/features/clipboard/register";
import "monaco-editor/features/wordHighlighter/register";
import "monaco-editor/features/bracketMatching/register";
import "monaco-editor/languages/definitions/python/register";
import "monaco-editor/languages/definitions/typescript/register";
import "monaco-editor/languages/definitions/javascript/register";
import "monaco-editor/languages/definitions/java/register";
import "monaco-editor/languages/definitions/kotlin/register";
import "monaco-editor/languages/definitions/go/register";
import "monaco-editor/languages/definitions/cpp/register";
import "monaco-editor/languages/definitions/csharp/register";
import "monaco-editor/languages/definitions/markdown/register";
import "monaco-editor/languages/definitions/ini/register";
import "monaco-editor/languages/definitions/bat/register";

(globalThis as { MonacoEnvironment?: unknown }).MonacoEnvironment = {
  getWorker: () => new Worker(new URL("./monaco.worker", import.meta.url), { name: "ainalyxr-monaco", type: "module" }),
};

let styled = false;
export function ensureStyles(): void {
  if (styled) return;
  styled = true;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL("monaco/editor.main.css", document.baseURI).href;
  document.head.append(link);
}

export { editor };

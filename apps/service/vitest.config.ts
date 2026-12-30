import { defineConfig } from "vitest/config";

// Each worker starts real Git processes and stand-in clients. On many-core
// Windows hosts concurrent process startup can exhaust unrelated test deadlines.
export default defineConfig({
  test: process.platform === "win32" ? { maxWorkers: 2, testTimeout: 15_000 } : {},
});

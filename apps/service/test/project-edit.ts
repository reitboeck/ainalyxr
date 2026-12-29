import type { Application } from "../src/application.js";
import type { ProjectSettings } from "../src/project-settings.js";

type Tokens = ReturnType<ProjectSettings["tokens"]>;

/** Use a fresh view for test setup. Conflict tests deliberately reuse a captured token. */
export async function setting(app: Application, field: keyof Tokens, value: unknown) {
  const none = new URLSearchParams();
  const view = await app.call("GET", "/api/project", none, {}) as { settingTokens: Tokens };
  return app.call("POST", "/api/" + field, none, { [field]: value, token: view.settingTokens[field] });
}

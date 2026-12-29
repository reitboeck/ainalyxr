import { provideZonelessChangeDetection } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { call } from "./app/api.js";
import { isLang, setLanguage } from "./app/i18n/index.js";
import { applyTheme } from "./app/theme.js";

// The language is set before the application's modules are loaded, so that every text they read,
// even at module load, is in it. Without an answer from the service the interface stays German.
// The colour scheme is set at once with its defaults and again from the settings, so the page is
// never drawn in no scheme.
async function start(): Promise<void> {
  applyTheme(null, null);
  const settings = await call<{ lang?: unknown; scheme?: unknown; mode?: unknown }>("GET", "/api/settings").catch(() => null);
  if (settings) applyTheme(settings.scheme, settings.mode);
  if (settings && isLang(settings.lang)) setLanguage(settings.lang);
  document.documentElement.lang = settings && isLang(settings.lang) ? settings.lang : "de";
  const { AppComponent } = await import("./app/app.component.js");
  await bootstrapApplication(AppComponent, { providers: [provideZonelessChangeDetection()] });
}

start().catch((error: unknown) => {
  console.error("ainalyxr could not start.", error);
});

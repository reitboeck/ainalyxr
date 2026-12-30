import { join } from "node:path";

/** Some Windows profiles have no Documents folder. The dialog also accepts a file name alone. */
export function suggestedPath(name: string, documents: () => string): string {
  try {
    return join(documents(), name);
  } catch {
    return name;
  }
}

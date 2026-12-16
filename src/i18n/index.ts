import { en, type UIStrings } from "./en";
import type { Locale } from "./config";

const strings: Partial<Record<Locale, UIStrings>> = { en };

export function t(locale: Locale = "en"): UIStrings {
  return strings[locale] ?? en;
}

export * from "./config";

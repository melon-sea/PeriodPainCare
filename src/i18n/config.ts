// Locale registry. English is live; the rest are registered but NOT enabled.
// Planned order: ja first, then zh-hant, then zh-hans / es / fr.
// To launch a locale: set `enabled: true`, add its UI strings file, add
// translated entries with the same `translationKey`, and add page wrappers
// under src/pages/<path>/ that render the shared views in src/views/.

export type Locale = "en" | "ja" | "zh-hant" | "zh-hans" | "es" | "fr";

export interface LocaleInfo {
  /** URL prefix; empty for the default locale. */
  path: string;
  /** BCP 47 tag for <html lang> and hreflang. */
  htmlLang: string;
  label: string;
  enabled: boolean;
}

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALES: Record<Locale, LocaleInfo> = {
  en: { path: "", htmlLang: "en", label: "English", enabled: true },
  ja: { path: "ja", htmlLang: "ja", label: "日本語", enabled: false },
  "zh-hant": { path: "zh-hant", htmlLang: "zh-Hant-TW", label: "繁體中文", enabled: false },
  "zh-hans": { path: "zh-hans", htmlLang: "zh-Hans", label: "简体中文", enabled: false },
  es: { path: "es", htmlLang: "es", label: "Español", enabled: false },
  fr: { path: "fr", htmlLang: "fr", label: "Français", enabled: false },
};

export function localePath(locale: Locale, path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  const prefix = LOCALES[locale].path;
  return prefix ? `/${prefix}${clean}` : clean;
}

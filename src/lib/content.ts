import { getCollection, type CollectionEntry } from "astro:content";
import type { Locale } from "../i18n/config";

/** Drafts render only in `astro dev` or a preview build (PUBLIC_SHOW_DRAFTS=1). */
export const SHOW_DRAFTS = import.meta.env.DEV || import.meta.env.PUBLIC_SHOW_DRAFTS === "1";

/** Hubs with fewer live articles than this are not generated in production. */
export const HUB_MIN_ARTICLES = 3;

export const HUBS = ["period-pain", "symptoms", "conditions", "relief"] as const;
export type Hub = (typeof HUBS)[number];

export function isLive(status: string): boolean {
  return status === "published" || SHOW_DRAFTS;
}

export async function getArticles(lang: Locale = "en"): Promise<CollectionEntry<"articles">[]> {
  const all = await getCollection("articles", (e) => e.data.lang === lang && isLive(e.data.status));
  return all.sort((a, b) => (a.data.priority + a.data.title).localeCompare(b.data.priority + b.data.title));
}

export function articleUrl(a: CollectionEntry<"articles">): string {
  return `/${a.data.hub}/${a.data.slug}/`;
}

export async function getHubsWithCounts(lang: Locale = "en") {
  const articles = await getArticles(lang);
  return HUBS.map((hub) => ({ hub, articles: articles.filter((a) => a.data.hub === hub) }));
}

export function formatDate(d: Date | undefined, lang: Locale = "en"): string {
  if (!d) return "";
  return d.toLocaleDateString(lang === "en" ? "en-US" : lang, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

export const TOOLS = {
  "cramp-scale": {
    name: "Cramp Severity Check",
    blurb: "Nine questions that show whether your pain looks typical or worth raising with a clinician.",
    href: "/tools/cramp-scale/",
  },
  "period-pain-tracker": {
    name: "Period Pain Tracker",
    blurb: "Log pain, where it hurts and what helped. Export a summary for your appointment.",
    href: "/tools/period-pain-tracker/",
  },
  "doctor-checklist": {
    name: "Doctor Visit Checklist",
    blurb: "Build a one-page sheet of your symptoms and questions to take to your appointment.",
    href: "/tools/doctor-checklist/",
  },
} as const;

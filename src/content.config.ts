import { defineCollection, reference } from "astro:content";
import { glob, file } from "astro/loaders";
import { z } from "astro/zod";

const locale = z.enum(["en", "ja", "zh-hant", "zh-hans", "es", "fr"]).default("en");
const status = z.enum(["draft", "review", "published"]);
const hub = z.enum(["period-pain", "symptoms", "conditions", "relief"]);
const toolId = z.enum(["cramp-scale", "period-pain-tracker", "doctor-checklist"]);

/** Medical articles. One MDX file per article per locale. */
const articles = defineCollection({
  // English keeps id = slug; other locales get "<lang>/<slug>" so translations never collide with English.
  loader: glob({
    pattern: "**/*.mdx",
    base: "./src/content/articles",
    generateId: ({ data }) => (!data.lang || data.lang === "en" ? String(data.slug) : `${data.lang}/${data.slug}`),
  }),
  schema: z
    .object({
      title: z.string().max(90),
      metaTitle: z.string().max(65).optional(),
      description: z.string().min(70).max(160),
      slug: z.string().regex(/^[a-z0-9-]+$/),
      hub,
      lang: locale,
      /** Same value across translations of one article; drives hreflang. */
      translationKey: z.string(),
      mainKeyword: z.string(),
      secondaryKeywords: z.array(z.string()).default([]),
      status,
      author: reference("people"),
      reviewer: reference("people").optional(),
      reviewedAt: z.coerce.date().optional(),
      publishedAt: z.coerce.date().optional(),
      updatedAt: z.coerce.date(),
      directAnswer: z.string().min(40),
      keyTakeaways: z.array(z.string()).min(3).max(5),
      /** Evidence-graded options shown in the "What may help" module. */
      options: z
        .array(
          z.object({
            name: z.string(),
            level: z.enum(["strong", "some", "limited"]),
            note: z.string(),
            refs: z.array(reference("references")).default([]),
          }),
        )
        .default([]),
      redFlags: z.array(reference("redFlags")).default([]),
      showRedFlagsEarly: z.boolean().default(false),
      faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
      references: z.array(reference("references")),
      relatedArticles: z.array(z.string()).default([]),
      relatedTools: z.array(toolId).default([]),
      relatedReview: z.string().optional(),
      priority: z.enum(["P0", "P1", "P2"]).default("P1"),
    })
    .superRefine((d, ctx) => {
      if (d.status === "published") {
        if (!d.reviewer) ctx.addIssue({ code: "custom", message: "Published article needs a named reviewer." });
        if (!d.reviewedAt) ctx.addIssue({ code: "custom", message: "Published article needs reviewedAt." });
        if (!d.publishedAt) ctx.addIssue({ code: "custom", message: "Published article needs publishedAt." });
      }
      if (d.references.length < 3) {
        ctx.addIssue({ code: "custom", message: "Article needs at least 3 references." });
      }
    }),
});

/** Writers and reviewers. Never invent a person or a credential. A medicalReviewer must be a licensed clinician with a public license lookup; anyone else is a contentReviewer. */
const people = defineCollection({
  loader: file("./src/content/people.json"),
  schema: z
    .object({
      name: z.string(),
      role: z.enum(["writer", "medicalReviewer", "contentReviewer", "editor"]),
      credentials: z.string().optional(),
      bio: z.string(),
      photo: z.string().optional(),
      licenseState: z.string().optional(),
      licenseUrl: z.string().url().optional(),
      sameAs: z.array(z.string().url()).default([]),
      isOrganization: z.boolean().default(false),
    })
    .superRefine((p, ctx) => {
      if (p.role === "medicalReviewer" && (!p.credentials || !p.licenseUrl)) {
        ctx.addIssue({ code: "custom", message: "Medical reviewer needs credentials and a public license lookup URL." });
      }
    }),
});

/** Shared reference library; articles cite by id. */
const references = defineCollection({
  loader: file("./src/content/references.json"),
  schema: z.object({
    title: z.string(),
    publisher: z.string(),
    url: z.string().url(),
    type: z.enum(["guideline", "study", "review", "patientEd", "regulatory"]),
    year: z.number().int().optional(),
    accessedAt: z.coerce.date(),
  }),
});

/** Warning signs. Each one is tied to a source; a reviewer confirms before launch. */
const redFlags = defineCollection({
  loader: file("./src/content/red-flags.json"),
  schema: z.object({
    sign: z.string(),
    urgency: z.enum(["urgent", "soon"]),
    sources: z.array(reference("references")).min(1),
    reviewerConfirmed: z.boolean().default(false),
  }),
});

/** Products for reviews. Hands-on test data is required when testMethod is handsOn. */
const products = defineCollection({
  loader: file("./src/content/products.json"),
  schema: z
    .object({
      name: z.string(),
      brand: z.string(),
      category: z.enum(["heating-pad", "wearable-heat", "heat-patch", "tens", "hot-water-bottle"]),
      priceRangeUsd: z.tuple([z.number(), z.number()]),
      affiliateLinks: z.array(z.object({ retailer: z.string(), url: z.string().url() })).default([]),
      testMethod: z.enum(["handsOn", "research"]),
      testedAt: z.coerce.date().optional(),
      testedBy: reference("people").optional(),
      testData: z
        .object({
          maxTempF: z.number().optional(),
          minutesToMaxTemp: z.number().optional(),
          autoShutoffMin: z.number().optional(),
          batteryMin: z.number().optional(),
          weightOz: z.number().optional(),
          photos: z.array(z.string()).default([]),
        })
        .optional(),
      fdaStatus: z.object({
        type: z.enum(["none", "registered", "510k", "deNovo"]),
        number: z.string().optional(),
        url: z.string().url().optional(),
        checkedAt: z.coerce.date(),
      }),
      pros: z.array(z.string()).default([]),
      cons: z.array(z.string()).default([]),
      bestFor: z.string().optional(),
      checkedAt: z.coerce.date(),
    })
    .superRefine((p, ctx) => {
      if (p.testMethod === "handsOn" && (!p.testData || !p.testedAt || !p.testedBy)) {
        ctx.addIssue({ code: "custom", message: "handsOn product needs testData, testedAt and testedBy." });
      }
      if ((p.fdaStatus.type === "510k" || p.fdaStatus.type === "deNovo") && (!p.fdaStatus.number || !p.fdaStatus.url)) {
        ctx.addIssue({ code: "custom", message: "FDA clearance claim needs the submission number and database URL." });
      }
    }),
});

/** Review roundups and comparisons. */
const reviews = defineCollection({
  loader: glob({ pattern: "**/*.mdx", base: "./src/content/reviews" }),
  schema: z.object({
    title: z.string(),
    description: z.string().min(70).max(160),
    slug: z.string(),
    lang: locale,
    translationKey: z.string(),
    mainKeyword: z.string(),
    status,
    kind: z.enum(["roundup", "single", "comparison"]),
    author: reference("people"),
    reviewer: reference("people").optional(),
    updatedAt: z.coerce.date(),
    picks: z
      .array(z.object({ product: reference("products"), label: z.string(), reason: z.string() }))
      .default([]),
    criteria: z.array(z.string()).default([]),
    relatedArticles: z.array(z.string()).default([]),
    references: z.array(reference("references")).default([]),
  }),
});

export const collections = { articles, people, references, redFlags, products, reviews };

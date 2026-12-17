// UI strings for English. ja.ts and zh-hant.ts copy this shape when those locales launch.
export const en = {
  siteName: "PeriodPainCare",
  tagline: "Evidence-based help for period pain",
  nav: {
    learn: "Learn",
    relief: "Relief",
    tools: "Tools",
    reviews: "Reviews",
    about: "About",
  },
  hubs: {
    "period-pain": { name: "Period Pain", blurb: "What's normal, why it hurts, and how long it lasts." },
    symptoms: { name: "Symptoms", blurb: "Cramps with nausea, back pain, one-sided pain and more." },
    conditions: { name: "Conditions", blurb: "Endometriosis, adenomyosis, fibroids and secondary dysmenorrhea." },
    relief: { name: "Pain Relief", blurb: "Heat, movement, medication: what helps and how strong the evidence is." },
  },
  article: {
    medicallyReviewedBy: "Medically reviewed by",
    contentReviewedBy: "Content reviewed by",
    writtenBy: "Written by",
    reviewed: "Reviewed",
    updated: "Updated",
    pendingReview: "Draft: pending review. Not published.",
    keyTakeaways: "Key takeaways",
    contents: "On this page",
    whatMayHelp: "What may help",
    faq: "Frequently asked questions",
    references: "References",
    related: "Related reading",
    relatedTools: "Try a free tool",
    disclaimer:
      "This content is for education and is not a substitute for medical advice. Talk to a clinician about your own symptoms.",
  },
  redFlags: {
    title: "When to contact a clinician",
    lead: "Period pain is common, but some signs mean it's worth getting checked.",
    more: "See the full list of warning signs",
  },
  evidence: {
    strong: "Well supported",
    some: "Some support",
    limited: "Limited evidence",
  },
  emergency:
    "If you have sudden, severe pain, fainting, very heavy bleeding, or a fever with pelvic pain, seek urgent medical care (call 911 in the US).",
  affiliate:
    "We may earn a commission when you buy through links on this page. It never affects how we rate products.",
  footer: {
    trust: "How we work",
    privacy: "Your data never leaves your device in our tools.",
  },
  newsletter: {
    title: "Get the printable period pain diary",
    body: "One email a month, a few days before you usually need it. Unsubscribe anytime.",
    cta: "Send it to me",
    privacy: "We only collect your email. We never ask about your symptoms.",
  },
} as const;

export type UIStrings = typeof en;

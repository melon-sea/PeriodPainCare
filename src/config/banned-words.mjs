// Claims the site must never make. Checked against every built page by scripts/build-checks.mjs.
// Legal review owns this list. Each entry: a regex (case-insensitive) and why it is banned.
// Pages that explain these words (e.g. the affiliate disclosure) can opt out per pattern
// with data-allow-claim="<id>" on the element that contains the phrase.
export const BANNED = [
  { id: "cure", pattern: "\\bcures?\\b|\\bcured\\b", why: "No product or remedy cures period pain or endometriosis." },
  { id: "guarantee", pattern: "\\bguarantee(d|s)?\\b", why: "Health outcomes cannot be guaranteed (FTC)." },
  { id: "miracle", pattern: "\\bmiracle\\b", why: "Unsubstantiated health claim." },
  { id: "instant", pattern: "\\binstant(ly)? relief\\b", why: "Unsubstantiated speed claim." },
  { id: "fda-approved", pattern: "\\bFDA[- ]approved\\b", why: "Devices are cleared or registered, rarely approved; use fdaStatus." },
  { id: "fda-cleared", pattern: "\\bFDA[- ]cleared\\b", why: "Only allowed next to a product whose fdaStatus is 510k or deNovo." },
  { id: "number-one", pattern: "#1\\b|\\bnumber one\\b", why: "Unsubstantiated ranking claim." },
  { id: "doctor-recommended", pattern: "\\bdoctor[- ]recommended\\b", why: "Implies an endorsement we do not have." },
];

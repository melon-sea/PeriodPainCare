// Runs after `astro build`. Removes noindex pages from the sitemap, then fails the
// build on compliance and link problems. `--preview` marks a build that includes drafts.
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { BANNED } from "../src/config/banned-words.mjs";

const DIST = "dist";
const errors = [];
const warnings = [];

const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const toUrl = (file) => "/" + relative(DIST, file).split(sep).join("/").replace(/index\.html$/, "");
const pages = walk(DIST)
  .filter((f) => f.endsWith(".html"))
  .map((f) => ({ url: toUrl(f), html: readFileSync(f, "utf8") }));
const urls = new Set(pages.map((p) => p.url));
const noindex = new Set(pages.filter((p) => /<meta name="robots" content="noindex/.test(p.html)).map((p) => p.url));

// 1. sitemap must list only indexable pages
for (const f of walk(DIST).filter((f) => /sitemap-\d+\.xml$/.test(f))) {
  const xml = readFileSync(f, "utf8").replace(/<url>.*?<\/url>/gs, (block) => {
    const path = new URL(block.match(/<loc>(.*?)<\/loc>/)[1]).pathname;
    return noindex.has(path) ? "" : block;
  });
  writeFileSync(f, xml);
}

const inbound = new Map();
for (const { url, html } of pages) {
  // 2. banned claims in visible text and metadata
  const visible = html
    .replace(/<(script|style|astro-island)\b[^>]*>[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]*data-allow-claim[^>]*>[\s\S]*?<\/[a-z0-9]+>/g, " ");
  const metas = [...visible.matchAll(/content="([^"]*)"/g)].map((m) => m[1]).join(" ");
  const text = `${visible.replace(/<[^>]+>/g, " ")} ${metas}`;
  for (const b of BANNED) {
    const hit = text.match(new RegExp(b.pattern, "i"));
    if (hit) errors.push(`${url}: banned claim "${hit[0]}" (${b.why})`);
  }

  // 3. links
  for (const [tag, href] of html.matchAll(/<a\b[^>]*?href="([^"]*)"[^>]*>/g)) {
    if (/[?&]tag=|amzn\.to|\/ref=/.test(href)) {
      if (!/rel="[^"]*sponsored/.test(tag)) errors.push(`${url}: affiliate link without rel="sponsored": ${href}`);
      if (!html.includes("notice-affiliate")) errors.push(`${url}: affiliate link without a disclosure notice`);
    }
    if (!href.startsWith("/") || href.startsWith("//")) continue;
    const path = href.split(/[?#]/)[0];
    if (/\.[a-z0-9]+$/i.test(path)) {
      if (!existsSync(join(DIST, path))) errors.push(`${url}: missing file ${path}`);
      continue;
    }
    if (!urls.has(path)) errors.push(`${url}: broken link ${path}`);
    else if (path !== url) inbound.set(path, (inbound.get(path) ?? new Set()).add(url));
  }

  // 4. tool pages load no third-party scripts
  if (url.startsWith("/tools/") && /<script[^>]+src="(https?:)?\/\//.test(html)) errors.push(`${url}: third-party script on a tool page`);

  if (!/<title>[^<]+<\/title>/.test(html)) errors.push(`${url}: missing <title>`);
  if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) errors.push(`${url}: needs exactly one <h1>`);
}

// 5. orphans
for (const u of urls) {
  if (noindex.has(u) || u === "/" || u === "/404.html") continue;
  const n = inbound.get(u)?.size ?? 0;
  if (n < 2) warnings.push(`${u}: only ${n} internal link(s) point here`);
}

// 6. one keyword per article, and stale reviews
const SRC = "src/content/articles";
const seen = new Map();
for (const f of walk(SRC).filter((f) => f.endsWith(".mdx"))) {
  const fm = readFileSync(f, "utf8").split(/^---\s*$/m)[1] ?? "";
  const get = (k) => fm.match(new RegExp(`^${k}:\\s*(.+)$`, "m"))?.[1].trim().replace(/^["']|["']$/g, "");
  const key = `${get("lang") ?? "en"}:${get("mainKeyword")?.toLowerCase()}`;
  if (seen.has(key)) errors.push(`${f}: mainKeyword duplicates ${seen.get(key)}`);
  seen.set(key, f);
  const reviewed = get("reviewedAt");
  if (reviewed && Date.now() - Date.parse(reviewed) > 365 * 864e5) warnings.push(`${f}: medical review is over 12 months old`);
}

warnings.forEach((w) => console.warn(`  warn  ${w}`));
errors.forEach((e) => console.error(`  FAIL  ${e}`));
console.log(`build-checks: ${pages.length} pages, ${errors.length} errors, ${warnings.length} warnings${process.argv.includes("--preview") ? " (preview, drafts included)" : ""}`);
process.exit(errors.length ? 1 : 0);

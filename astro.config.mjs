import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://periodpaincare.com",
  output: "static",
  trailingSlash: "always",
  build: { format: "directory" },
  // Drafts and thin hubs are not generated in a production build at all,
  // so the sitemap only ever lists indexable pages. build-checks.mjs verifies this.
  integrations: [mdx(), react(), sitemap()],
});

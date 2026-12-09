import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

// Served at 0xhunterkiller.kernel9.com/daily/ as a project site under the
// 0xhunterkiller.github.io user site. Keep base in step with src/lib/site.ts.
export default defineConfig({
  site: "https://0xhunterkiller.kernel9.com",
  base: "/daily",
  outDir: "out",
  trailingSlash: "always",
  build: {
    format: "directory",
    // ~4 KB of CSS: inlining it removes the only render-blocking request.
    inlineStylesheets: "always",
  },
  integrations: [sitemap()],
  devToolbar: { enabled: false },
});

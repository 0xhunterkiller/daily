import rss from "@astrojs/rss";
import type { APIRoute } from "astro";
import { getIssues } from "@/lib/content";
import { renderMarkdown } from "@/lib/markdown";
import { SITE, absolute } from "@/lib/site";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const GET: APIRoute = async () => {
  const items = await Promise.all(
    getIssues().map(async (i) => {
      const body = await renderMarkdown(i.body, { highlight: false });
      return {
        title: `#${i.issue}: ${i.question}`,
        link: absolute(`issues/${i.slug}/`),
        pubDate: new Date(`${i.date}T00:00:00Z`),
        categories: i.tags,
        description: i.question,
        content: `${body}\n<h2>Run it</h2>\n<pre><code>${esc(i.verify)}</code></pre>\n<p>Source: ${esc(i.source)}</p>`,
      };
    }),
  );

  return rss({
    title: SITE.name,
    description: SITE.description,
    site: SITE.url,
    trailingSlash: true,
    items,
    customData: `<language>en</language><atom:link href="${absolute("feed.xml")}" rel="self" type="application/rss+xml"/>`,
    xmlns: { atom: "http://www.w3.org/2005/Atom" },
  });
};

import rss from "@astrojs/rss";
import type { APIRoute } from "astro";
import { getPosts } from "@/lib/content";
import { renderInline, renderMarkdown } from "@/lib/markdown";
import { SITE, absolute } from "@/lib/site";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const GET: APIRoute = async () => {
  const items = await Promise.all(
    getPosts().map(async (p) => {
      let content = await renderMarkdown(p.body, { highlight: false });
      if (p.verify) content += `\n<h2>Run it</h2>\n<pre><code>${esc(p.verify)}</code></pre>`;
      if (p.refs.length) {
        const refs = await Promise.all(p.refs.map(renderInline));
        content += `\n<h2>References</h2>\n<ol>${refs.map((r) => `<li>${r}</li>`).join("")}</ol>`;
      }
      return {
        title: p.title,
        link: absolute(`posts/${p.slug}/`),
        pubDate: new Date(`${p.date}T00:00:00Z`),
        categories: p.tags,
        description: p.title,
        content,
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

import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import { createHighlighter, type Highlighter } from "shiki";
import type { Root as HastRoot, Element, ElementContent } from "hast";

const LANGS = ["c", "cpp", "bash", "shellscript", "go", "rust", "python", "yaml", "json", "text"];
const THEMES = { light: "github-light-default", dark: "github-dark-default" } as const;

let highlighterPromise: Promise<Highlighter> | null = null;
function getHighlighter() {
  highlighterPromise ??= createHighlighter({ themes: Object.values(THEMES), langs: LANGS });
  return highlighterPromise;
}

function textOf(node: ElementContent): string {
  if (node.type === "text") return node.value;
  if (node.type === "element") return node.children.map(textOf).join("");
  return "";
}

/** Shiki output with both themes as CSS variables; globals.css picks one per color scheme. */
export async function highlight(code: string, lang: string): Promise<string> {
  const hl = await getHighlighter();
  const known = hl.getLoadedLanguages().includes(lang) ? lang : "text";
  return hl.codeToHtml(code, { lang: known, themes: THEMES, defaultColor: false });
}

function rehypeShiki(hl: Highlighter) {
  return (tree: HastRoot) => {
    const walk = (parent: HastRoot | Element) => {
      parent.children.forEach((child, i) => {
        if (child.type !== "element") return;
        const code = child.tagName === "pre" ? child.children[0] : undefined;
        if (code?.type === "element" && code.tagName === "code") {
          const cls = (code.properties.className as string[] | undefined) ?? [];
          const lang = cls.find((c) => c.startsWith("language-"))?.slice(9) ?? "text";
          const known = hl.getLoadedLanguages().includes(lang) ? lang : "text";
          const out = hl.codeToHast(textOf(code).replace(/\n$/, ""), {
            lang: known,
            themes: THEMES,
            defaultColor: false,
          });
          parent.children[i] = out.children[0] as Element;
          return;
        }
        walk(child);
      });
    };
    walk(tree);
  };
}

export async function renderMarkdown(md: string, opts: { highlight?: boolean } = {}): Promise<string> {
  const doHighlight = opts.highlight ?? true;
  const processor = unified().use(remarkParse).use(remarkGfm).use(remarkRehype).use(rehypeSlug);
  if (doHighlight) processor.use(rehypeShiki, await getHighlighter());
  const file = await processor.use(rehypeStringify).process(md);
  return String(file);
}

/** One line of markdown (links, emphasis, code) as inline HTML, without the wrapping <p>. */
export async function renderInline(md: string): Promise<string> {
  const html = await renderMarkdown(md, { highlight: false });
  return html.trim().replace(/^<p>([\s\S]*)<\/p>$/, "$1");
}

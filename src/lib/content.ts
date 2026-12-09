import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export const POSTS_DIR = path.join(process.cwd(), "content", "posts");
export const FILENAME_RE = /^(\d{4})-([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/;

export type RawPost = {
  file: string;
  slug: string;
  data: Record<string, unknown>;
  body: string;
};

export type Post = {
  slug: string;
  number: number;
  date: string;
  title: string;
  tags: string[];
  /** Optional: citations, shown as a numbered References section at the end. Markdown allowed. */
  refs: string[];
  /** Optional: a command the reader can run, shown in a "Run it" box. */
  verify?: string;
  body: string;
};

export function readRawPosts(dir = POSTS_DIR): RawPost[] {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((file) => {
      const parsed = matter(fs.readFileSync(path.join(dir, file), "utf8"));
      return {
        file,
        slug: file.replace(/\.md$/, ""),
        data: parsed.data,
        body: parsed.content,
      };
    });
}

// gray-matter turns an unquoted YAML date into a Date at UTC midnight.
export function normalizeDate(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return Number.isNaN(Date.parse(value)) ? null : value;
  }
  return null;
}

const optionalText = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

export function toPost(raw: RawPost): Post {
  const d = raw.data;
  return {
    slug: raw.slug,
    number: d.number as number,
    date: normalizeDate(d.date) ?? "",
    title: String(d.title),
    tags: Array.isArray(d.tags) ? d.tags.map(String) : [],
    refs: Array.isArray(d.refs) ? d.refs.map((r) => String(r).trim()).filter(Boolean) : [],
    verify: optionalText(d.verify),
    body: raw.body,
  };
}

let cache: Post[] | null = null;

/** All posts, newest first. Validity is enforced by scripts/lint-posts.ts before build. */
export function getPosts(): Post[] {
  if (!cache) {
    cache = readRawPosts()
      .map(toPost)
      .sort((a, b) => b.number - a.number);
  }
  return cache;
}

export function getPost(slug: string): Post | undefined {
  return getPosts().find((p) => p.slug === slug);
}

export function getNeighbors(slug: string): { prev?: Post; next?: Post } {
  const all = getPosts();
  const idx = all.findIndex((p) => p.slug === slug);
  return { prev: all[idx + 1], next: all[idx - 1] };
}

export function getTags(): string[] {
  return [...new Set(getPosts().flatMap((p) => p.tags))].sort();
}

export function getPostsByTag(tag: string): Post[] {
  return getPosts().filter((p) => p.tags.includes(tag));
}

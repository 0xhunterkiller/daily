import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export const ISSUES_DIR = path.join(process.cwd(), "content", "issues");
export const FILENAME_RE = /^(\d{4})-([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/;

export type RawIssue = {
  file: string;
  slug: string;
  data: Record<string, unknown>;
  body: string;
};

export type Issue = {
  slug: string;
  issue: number;
  date: string;
  question: string;
  source: string;
  tags: string[];
  k8sBridge: boolean;
  verify: string;
  body: string;
};

export function readRawIssues(dir = ISSUES_DIR): RawIssue[] {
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

export function toIssue(raw: RawIssue): Issue {
  const d = raw.data;
  return {
    slug: raw.slug,
    issue: d.issue as number,
    date: normalizeDate(d.date) ?? "",
    question: String(d.question),
    source: String(d.source),
    tags: (d.tags as string[]).map(String),
    k8sBridge: d.k8s_bridge === true,
    verify: String(d.verify).trim(),
    body: raw.body,
  };
}

let cache: Issue[] | null = null;

/** All issues, newest first. Validity is enforced by scripts/lint-issues.ts before build. */
export function getIssues(): Issue[] {
  if (!cache) {
    cache = readRawIssues()
      .map(toIssue)
      .sort((a, b) => b.issue - a.issue);
  }
  return cache;
}

export function getIssue(slug: string): Issue | undefined {
  return getIssues().find((i) => i.slug === slug);
}

export function getNeighbors(slug: string): { prev?: Issue; next?: Issue } {
  const all = getIssues();
  const idx = all.findIndex((i) => i.slug === slug);
  return { prev: all[idx + 1], next: all[idx - 1] };
}

export function getTags(): string[] {
  return [...new Set(getIssues().flatMap((i) => i.tags))].sort();
}

export function getIssuesByTag(tag: string): Issue[] {
  return getIssues().filter((i) => i.tags.includes(tag));
}

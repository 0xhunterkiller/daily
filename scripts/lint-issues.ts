// Enforces the content model. Run before every build; exits non-zero on any violation.
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import { toString } from "mdast-util-to-string";
import type { Root } from "mdast";
import { FILENAME_RE, normalizeDate, readRawIssues } from "../src/lib/content";

const MAX_WORDS = 180;
const REQUIRED = ["issue", "date", "question", "source", "tags", "k8s_bridge", "verify"] as const;
const TAG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const errors: string[] = [];
const fail = (file: string, msg: string) => errors.push(`${file}: ${msg}`);

const parser = unified().use(remarkParse).use(remarkGfm);
const raws = readRawIssues();

if (raws.length === 0) errors.push("content/issues: no issues found");

const seen = new Map<number, string>();
const dated: { n: number; date: string; file: string }[] = [];

for (const { file, data, body } of raws) {
  const m = FILENAME_RE.exec(file);
  if (!m) fail(file, "filename must be NNNN-slug.md (lowercase, hyphenated slug)");

  for (const key of REQUIRED) {
    if (!(key in data) || data[key] === null || data[key] === undefined) fail(file, `missing frontmatter field "${key}"`);
  }

  const n = data.issue;
  if (!Number.isInteger(n) || (n as number) < 1) {
    fail(file, `"issue" must be a positive integer, got ${JSON.stringify(n)}`);
  } else {
    const num = n as number;
    if (seen.has(num)) fail(file, `issue ${num} duplicates ${seen.get(num)}`);
    seen.set(num, file);
    if (m && Number(m[1]) !== num) fail(file, `filename number ${m[1]} does not match issue ${num}`);
  }

  const date = normalizeDate(data.date);
  if ("date" in data && !date) fail(file, `"date" must be YYYY-MM-DD, got ${JSON.stringify(data.date)}`);
  if (date && Number.isInteger(n)) dated.push({ n: n as number, date, file });

  for (const key of ["question", "source"] as const) {
    if (key in data && (typeof data[key] !== "string" || !(data[key] as string).trim())) {
      fail(file, `"${key}" must be a non-empty string`);
    }
  }

  if ("tags" in data) {
    const tags = data.tags;
    if (!Array.isArray(tags) || tags.length === 0) {
      fail(file, `"tags" must be a non-empty list`);
    } else {
      for (const t of tags) {
        if (typeof t !== "string" || !TAG_RE.test(t)) fail(file, `tag ${JSON.stringify(t)} must be lowercase a-z, 0-9 and hyphens`);
      }
    }
  }

  if ("k8s_bridge" in data && typeof data.k8s_bridge !== "boolean") fail(file, `"k8s_bridge" must be true or false`);

  if ("verify" in data && (typeof data.verify !== "string" || !data.verify.trim())) fail(file, `"verify" must be non-empty`);

  // Body: exactly one prose paragraph; fenced code blocks are the only other thing allowed.
  const tree = parser.parse(body) as Root;
  const paragraphs = tree.children.filter((c) => c.type === "paragraph");
  const other = tree.children.filter((c) => c.type !== "paragraph" && c.type !== "code");
  if (paragraphs.length !== 1) fail(file, `body must have exactly one prose paragraph, found ${paragraphs.length}`);
  for (const node of other) {
    fail(file, `body may contain only one paragraph and code blocks, found "${node.type}" at line ${node.position?.start.line}`);
  }
  if (paragraphs.length >= 1) {
    const words = paragraphs.map((p) => toString(p)).join(" ").split(/\s+/).filter(Boolean).length;
    if (words > MAX_WORDS) fail(file, `paragraph is ${words} words, limit is ${MAX_WORDS}`);
  }
}

const nums = [...seen.keys()].sort((a, b) => a - b);
nums.forEach((num, i) => {
  if (num !== i + 1) errors.push(`issue numbers must run 1..N with no gaps: expected ${i + 1}, found ${num} (${seen.get(num)})`);
});

dated.sort((a, b) => a.n - b.n);
for (let i = 1; i < dated.length; i++) {
  if (dated[i].date < dated[i - 1].date) {
    errors.push(`${dated[i].file}: date ${dated[i].date} is earlier than issue ${dated[i - 1].n} (${dated[i - 1].date})`);
  }
}

if (errors.length) {
  console.error(`lint-issues: ${errors.length} problem(s)\n` + errors.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}
console.log(`lint-issues: ${raws.length} issue(s) OK`);

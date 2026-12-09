// Checks the post files before every build; exits non-zero on any problem.
// It only checks structure. What a post says, and how long it is, is up to the author.
import { FILENAME_RE, normalizeDate, readRawPosts } from "../src/lib/content";

const REQUIRED = ["number", "date", "title"] as const;
const TAG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const errors: string[] = [];
const fail = (file: string, msg: string) => errors.push(`${file}: ${msg}`);

const raws = readRawPosts();
if (raws.length === 0) errors.push("content/posts: no posts found");

const seen = new Map<number, string>();
const dated: { n: number; date: string; file: string }[] = [];

for (const { file, data, body } of raws) {
  const m = FILENAME_RE.exec(file);
  if (!m) fail(file, "filename must be NNNN-slug.md (lowercase, hyphenated slug)");

  for (const key of REQUIRED) {
    if (data[key] === undefined || data[key] === null) fail(file, `missing frontmatter field "${key}"`);
  }

  const n = data.number;
  if (n !== undefined) {
    if (!Number.isInteger(n) || (n as number) < 1) {
      fail(file, `"number" must be a positive integer, got ${JSON.stringify(n)}`);
    } else {
      const num = n as number;
      if (seen.has(num)) fail(file, `number ${num} duplicates ${seen.get(num)}`);
      seen.set(num, file);
      if (m && Number(m[1]) !== num) fail(file, `filename number ${m[1]} does not match number ${num}`);
    }
  }

  const date = normalizeDate(data.date);
  if (data.date !== undefined && !date) fail(file, `"date" must be YYYY-MM-DD, got ${JSON.stringify(data.date)}`);
  if (date && Number.isInteger(n)) dated.push({ n: n as number, date, file });

  if (data.title !== undefined && (typeof data.title !== "string" || !data.title.trim())) {
    fail(file, `"title" must be a non-empty string`);
  }

  // Optional fields: fine to leave out, but must be the right shape when present.
  if (data.tags !== undefined) {
    if (!Array.isArray(data.tags)) fail(file, `"tags" must be a list, like [linux, memory]`);
    else for (const t of data.tags) {
      if (typeof t !== "string" || !TAG_RE.test(t)) fail(file, `tag ${JSON.stringify(t)} must be lowercase a-z, 0-9 and hyphens`);
    }
  }
  if (data.refs !== undefined) {
    if (!Array.isArray(data.refs) || data.refs.length === 0) fail(file, `"refs" must be a non-empty list of citations`);
    else for (const r of data.refs) {
      if (typeof r !== "string" || !r.trim()) fail(file, `each entry in "refs" must be non-empty text`);
    }
  }
  if (data.verify !== undefined && typeof data.verify !== "string") fail(file, `"verify" must be text`);
  if (data.source !== undefined) fail(file, `"source" is no longer used; put citations in "refs" instead`);

  if (!body.trim()) fail(file, "post body is empty");
}

const nums = [...seen.keys()].sort((a, b) => a - b);
nums.forEach((num, i) => {
  if (num !== i + 1) errors.push(`post numbers must run 1..N with no gaps: expected ${i + 1}, found ${num} (${seen.get(num)})`);
});

dated.sort((a, b) => a.n - b.n);
for (let i = 1; i < dated.length; i++) {
  if (dated[i].date < dated[i - 1].date) {
    errors.push(`${dated[i].file}: date ${dated[i].date} is earlier than post ${dated[i - 1].n} (${dated[i - 1].date})`);
  }
}

if (errors.length) {
  console.error(`lint-posts: ${errors.length} problem(s)\n` + errors.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}
console.log(`lint-posts: ${raws.length} post(s) OK`);

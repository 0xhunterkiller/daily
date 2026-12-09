# daily

The site for <https://0xhunterkiller.kernel9.com/daily/>, a systems-internals newsletter. Each issue
answers one "how does this actually work underneath?" question in a single paragraph,
plus one command you run on your own Linux machine to see it.

Astro (static output) with markdown rendered at build time. There is no server, CMS or
database, and the only JavaScript on the site is the copy button.

## Add an issue

1. Create `content/issues/NNNN-slug.md`. `NNNN` is the next issue number, zero-padded
   (`0003-...`). The slug is lowercase words joined by hyphens, and it becomes the URL:
   `/daily/issues/0003-slug/`.
2. Fill in the frontmatter. Every field is required:

   ```yaml
   ---
   issue: 3
   date: 2026-12-03
   question: "How does the kernel pick which CPU a woken thread runs on?"
   source: "GIOS P3L1 Scheduling"
   tags: [scheduler, cfs]
   k8s_bridge: false
   verify: |
     taskset -c 0 ./spin & perf sched latency
   ---
   ```

3. Write the body: exactly **one** paragraph of 180 words or fewer. If the reader needs a
   helper program, add it below the paragraph as fenced code blocks (for example
   ` ```c `). Nothing else is allowed: no headings, lists, quotes or second paragraph.
4. Run `npm run lint:issues`, then push to `main`.

The linter (`scripts/lint-issues.ts`) fails the build if any of these break:

- a required field is missing, or `verify` is empty
- `issue` numbers are not unique and sequential from 1, or a filename number does not
  match its `issue`
- `date` is not `YYYY-MM-DD`, or is earlier than the previous issue's date
- tags are not lowercase `a-z0-9-`
- the body is not exactly one paragraph (code blocks excluded), or runs over 180 words

`k8s_bridge: true` adds a "k8s bridge" marker to the issue footer, for issues that
explain a Kubernetes behaviour.

## Run locally

Requires Node 22.23.4 or newer (see `.nvmrc`).

```sh
npm ci
npm run dev           # http://localhost:4321/daily/, live reload
npm run build         # lint issues, build, write the static site to out/
npm run preview       # serve out/ at http://localhost:4173/daily/
```

`npm run build` runs `lint:issues`, then `astro build`. Astro ships no JavaScript
unless a component asks for it; the only one that does is `RunIt.astro` (the copy
button). CSS is inlined into each page.

Every page lives under `/daily/`. Build links with `path()` from `src/lib/site.ts`
(for example `path("tags/futex/")`), never a bare `/...`, or they will point at the
portfolio instead of this site.

## Layout

```
content/issues/            the issues (markdown + frontmatter)
src/pages/                 routes (each file is a URL)
  index.astro              /daily/                    latest issue + previous issues
  issues/[slug].astro      /daily/issues/0001-slug/   one issue, prev/next
  tags/[tag].astro         /daily/tags/futex/
  feed.xml.ts              /daily/feed.xml            RSS 2.0, full content
  404.astro
src/layouts/Base.astro     <head>, header, footer around every page
src/components/            IssueArticle, RunIt (the "Run it" box), IssueList
src/lib/content.ts         reads and sorts issues
src/lib/markdown.ts        unified pipeline + shiki (build-time highlighting)
src/lib/site.ts            site name, URL, description, path() for links
src/styles/global.css      colours, fonts, light/dark, code themes
scripts/lint-issues.ts     the content rules
public/                    favicon (copied to out/ as-is)
```

Each `.astro` file has a TypeScript block between `---` fences that runs at build time,
then markup, then an optional `<style>` block scoped to that component.

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which runs `npm ci`, lints the
issues, builds, and deploys `out/` to GitHub Pages.

The repo is `0xhunterkiller/daily`, a project site. GitHub serves project sites under
the user site's custom domain, and the user site (`0xhunterkiller/0xhunterkiller.github.io`,
the portfolio) owns `0xhunterkiller.kernel9.com`. So this site appears at
`0xhunterkiller.kernel9.com/daily/` with no CNAME file, DNS record or custom-domain
setting of its own.

Pages must be set to *Settings, Pages, Source: GitHub Actions*. The repo is public,
because free accounts only serve Pages from public repos.

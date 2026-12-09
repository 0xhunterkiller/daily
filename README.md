# 0xhunterkiller/daily

Daily posts by 0xhunterkiller, served at <https://0xhunterkiller.kernel9.com/daily/>.

Astro (static output) with markdown rendered at build time. There is no server, CMS or
database. The only JavaScript on the site is the copy button on a "Run it" box.

## Add a post

1. Create `content/posts/NNNN-slug.md`. `NNNN` is the next post number, zero-padded
   (`0003-...`). The slug is lowercase words joined by hyphens, and it becomes the URL:
   `/daily/posts/0003-slug/`.
2. Add frontmatter. Only `number`, `date` and `title` are required:

   ```yaml
   ---
   number: 3
   date: 2026-12-10
   title: "Anything you like"
   tags: [linux, notes]          # optional
   refs:                         # optional: a numbered References section at the end
     - "[Futexes Are Tricky](https://www.akkadia.org/drepper/futex.pdf), Ulrich Drepper"
     - "`man 2 futex`"
   verify: |                     # optional: shows a "Run it" box with a copy button
     uname -a
   ---
   ```

3. Write the post in markdown below it: paragraphs, headings, lists, quotes, code blocks,
   tables, images. There is no length limit.
4. Run `npm run lint:posts`, then push to `main`.

The linter (`scripts/lint-posts.ts`) only checks structure, and fails the build if:

- `number`, `date` or `title` is missing, or the body is empty
- post numbers are not unique and sequential from 1, or a filename number does not
  match its `number`
- `date` is not `YYYY-MM-DD`, or is earlier than the previous post's date
- an optional field is the wrong shape (tags must be lowercase `a-z0-9-`; `refs` must be
  a list of text)

## Run locally

Requires Node 22.23.4 or newer (see `.nvmrc`).

```sh
npm ci
npm run dev           # http://localhost:4321/daily/, live reload
npm run build         # lint posts, build, write the static site to out/
npm run preview       # serve out/ at http://localhost:4173/daily/
```

`npm run build` runs `lint:posts`, then `astro build`. Astro ships no JavaScript
unless a component asks for it; the only one that does is `RunIt.astro` (the copy
button). CSS is inlined into each page.

Every page lives under `/daily/`. Build links with `path()` from `src/lib/site.ts`
(for example `path("tags/futex/")`), never a bare `/...`, or they will point at the
portfolio instead of this site.

## Layout

```
content/posts/             the posts (markdown + frontmatter)
src/pages/                 routes (each file is a URL)
  index.astro              /daily/                    latest post + previous posts
  posts/[slug].astro       /daily/posts/0001-slug/    one post, prev/next
  tags/[tag].astro         /daily/tags/futex/
  feed.xml.ts              /daily/feed.xml            RSS 2.0, full content
  404.astro
src/layouts/Base.astro     <head>, header, footer around every page
src/components/            PostArticle, RunIt (the "Run it" box), PostList
src/lib/content.ts         reads and sorts posts
src/lib/markdown.ts        unified pipeline + shiki (build-time highlighting)
src/lib/site.ts            site name, URL, description, path() for links
src/styles/global.css      colours, fonts, light/dark, code themes
scripts/lint-posts.ts      structural checks on posts
public/                    favicon (copied to out/ as-is)
```

Each `.astro` file has a TypeScript block between `---` fences that runs at build time,
then markup, then an optional `<style>` block scoped to that component.

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which runs `npm ci`, lints the
posts, builds, and deploys `out/` to GitHub Pages.

The repo is `0xhunterkiller/daily`, a project site. GitHub serves project sites under
the user site's custom domain, and the user site (`0xhunterkiller/0xhunterkiller.github.io`,
the portfolio) owns `0xhunterkiller.kernel9.com`. So this site appears at
`0xhunterkiller.kernel9.com/daily/` with no CNAME file, DNS record or custom-domain
setting of its own.

Pages must be set to *Settings, Pages, Source: GitHub Actions*. The repo is public,
because free accounts only serve Pages from public repos.

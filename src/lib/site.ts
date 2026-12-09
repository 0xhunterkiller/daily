const ORIGIN = "https://0xhunterkiller.kernel9.com";
const BASE = "/daily";

export const SITE = {
  name: "daily.kernel9",
  origin: ORIGIN,
  base: BASE,
  /** Absolute URL of the site root, with a trailing slash. */
  url: `${ORIGIN}${BASE}/`,
  description:
    "One systems-internals question a day, answered in a single paragraph, plus one command to see it on your own Linux machine.",
};

/** Site-relative path to a page or file, e.g. path("issues/0001-x/") is "/daily/issues/0001-x/". */
export function path(p = ""): string {
  return `${BASE}/${p.replace(/^\/+/, "")}`;
}

/** Absolute URL, for canonical links and the feed. */
export function absolute(p = ""): string {
  return `${ORIGIN}${path(p)}`;
}

export function issueNo(n: number) {
  return `#${String(n).padStart(4, "0")}`;
}

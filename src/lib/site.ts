const ORIGIN = "https://0xhunterkiller.kernel9.com";
const BASE = "/daily";

export const SITE = {
  name: "0xhunterkiller/daily",
  /** The portfolio: the home page this site hangs off. */
  home: ORIGIN + "/",
  origin: ORIGIN,
  base: BASE,
  /** Absolute URL of the site root, with a trailing slash. */
  url: `${ORIGIN}${BASE}/`,
  description: "Daily posts by 0xhunterkiller.",
};

/** Site-relative path to a page or file, e.g. path("posts/0001-x/") is "/daily/posts/0001-x/". */
export function path(p = ""): string {
  return `${BASE}/${p.replace(/^\/+/, "")}`;
}

/** Absolute URL, for canonical links and the feed. */
export function absolute(p = ""): string {
  return `${ORIGIN}${path(p)}`;
}

export function postNo(n: number) {
  return `#${String(n).padStart(4, "0")}`;
}

/** Public origin used in canonical URLs, og:url, structured data and the sitemap. */
export const SITE_URL = "https://guiacomercialclicknegocios.lovable.app";

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path === "/" ? "/" : path}`;
}

/** Self-referencing og:url meta entry for a page path. */
export function ogUrl(path: string) {
  return { property: "og:url", content: absoluteUrl(path) };
}

/** Self-referencing canonical link for a page path (leaf routes only). */
export function canonicalLink(path: string) {
  return { rel: "canonical", href: absoluteUrl(path) };
}

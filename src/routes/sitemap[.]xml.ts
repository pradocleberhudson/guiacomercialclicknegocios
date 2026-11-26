import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { createPublicClient } from "@/lib/public-client";
import { SITE_URL } from "@/lib/seo";
import {
  isSitemapRouteIncluded,
  sitemapPathForLocation,
  sitemapStaticPaths,
  sitemapXML,
  type SitemapEntry,
} from "@/lib/sitemap";

const PAGE_SIZE = 1000;

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const router = await getRouterInstance();
        const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));
        const sb = createPublicClient();

        // Active cities.
        if (isSitemapRouteIncluded(router.routesById["/cidade/$slug"])) {
          for (let offset = 0; ; ) {
            const { data, error } = await sb
              .from("cities")
              .select("slug")
              .eq("active", true)
              .order("id")
              .range(offset, offset + PAGE_SIZE - 1);
            if (error) throw error;
            if (data.length === 0) break;
            for (const row of data) {
              const location = router.buildLocation({
                to: "/cidade/$slug",
                params: { slug: row.slug },
                search: () => ({}),
                hash: "",
              });
              const path = sitemapPathForLocation(router, location, "/cidade/$slug");
              if (path) entries.push({ path });
            }
            offset += data.length;
          }
        }

        // Active categories.
        if (isSitemapRouteIncluded(router.routesById["/categoria/$slug"])) {
          for (let offset = 0; ; ) {
            const { data, error } = await sb
              .from("categories")
              .select("slug")
              .eq("active", true)
              .order("id")
              .range(offset, offset + PAGE_SIZE - 1);
            if (error) throw error;
            if (data.length === 0) break;
            for (const row of data) {
              const location = router.buildLocation({
                to: "/categoria/$slug",
                params: { slug: row.slug },
                search: () => ({}),
                hash: "",
              });
              const path = sitemapPathForLocation(router, location, "/categoria/$slug");
              if (path) entries.push({ path });
            }
            offset += data.length;
          }
        }

        // Approved businesses. Example ("Exemplo") listings are noindex, so they stay out.
        if (isSitemapRouteIncluded(router.routesById["/empresa/$slug"])) {
          for (let offset = 0; ; ) {
            const { data, error } = await sb
              .from("businesses")
              .select("slug, updated_at")
              .eq("status", "approved")
              .eq("is_demo", false)
              .order("id")
              .range(offset, offset + PAGE_SIZE - 1);
            if (error) throw error;
            if (data.length === 0) break;
            for (const row of data) {
              const location = router.buildLocation({
                to: "/empresa/$slug",
                params: { slug: row.slug },
                search: () => ({}),
                hash: "",
              });
              const path = sitemapPathForLocation(router, location, "/empresa/$slug");
              if (path) entries.push({ path, lastmod: row.updated_at });
            }
            offset += data.length;
          }
        }

        if (entries.length === 0) {
          return new Response(
            'No pages are included in this sitemap. Check route decisions and ancestor exclusions. Setting "exclude-subtree" on the root excludes the entire site.',
            { status: 404, headers: { "Cache-Control": "no-store" } },
          );
        }
        return new Response(sitemapXML(SITE_URL, entries), {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});

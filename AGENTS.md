<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules (Click Negócios)

- Public pages read data through server functions in `src/lib/public.functions.ts` using the publishable client (`src/lib/public-client.ts`); RLS only exposes approved businesses. Why: SSR-safe, no secrets in loaders.
- Sponsored ordering lives only in `src/lib/ranking.ts` (plan priority counts only while `plan_expires_at` is in the future; text match beats sponsorship). Why: one place for the commercial rule, covered by `src/test/ranking.test.ts`.
- Business commercial fields (status, plan, counters, owner) are protected by the `protect_business_fields` DB trigger; never rely on the UI to enforce them.
- Signed-in pages live under `src/routes/_authenticated/`; admin access is checked with `has_role` in the route and enforced by RLS.
- Uploaded media go to the private `business-media` bucket (public buckets are blocked in this workspace); store long-lived signed URLs.
- Logo artwork comes from the user's file as a CDN asset (`src/assets/click-negocios-logo-horizontal.png.asset.json`); favicon is `public/favicon.png`.
- Canonical/og:url come from `src/lib/seo.ts` (single public origin); every route declares `staticData.sitemap` and `/sitemap.xml` is built from the router plus live cities, categories and non-example approved businesses. Why: no hand-kept URL lists.
- Visitor consent goes only through `src/lib/consent.ts` (`canTrack`/`saveChoices`); the Consent Mode defaults in `src/lib/consent-defaults.ts` stay the first head script. Why: one stored answer per purpose, read by Lovable analytics.
- Advertiser reads and form saves use authenticated functions in `src/lib/advertiser.functions.ts`, explicitly scoped to owner_id; media and offer mutations use the browser client with existing owner RLS. Why: pending businesses remain readable only by their owner and commercial fields never enter the form projection.
- Advertiser mutations invalidate the business detail and owner list queries before reporting success; image previews use MediaPreview with fixed dimensions and loading/error states. Why: saved media and ordering must be visible without reloading or shifting the layout.
- External hosting resolves a complete runtime public backend pair first, then the bundled VITE public pair; the server entry supplies that fallback to generated auth middleware. Why: external hosts do not inherit Cloud runtime variables, and URL/key pairs must never be mixed.
- Render the logo asset using its absolute published origin when its pointer is relative. Why: the asset proxy path is not served by external hosts.
- Administrative content uses schema-validated authenticated server functions and role-checked, RLS-preserving database operations with transactional audit logs; taxonomy and plans are deactivated instead of deleted. Why: prevent unauthorized changes, partial audit writes and broken business references.
- Administrative modules live in the protected parameterized content route and share field definitions, pagination and query invalidation. Why: consistent forms and immediate read-back across public pages.
- AI recommendations use `src/lib/recommendations.functions.ts` and display only model-selected IDs that resolve to approved, non-demo public businesses; unknown IDs and demo rows are discarded before rendering. Why: the model may rank real inventory but must never invent companies or present examples as real.

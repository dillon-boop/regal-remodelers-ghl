# Regal Remodelers — GitHub and HighLevel export

This repository contains the complete Regal Remodelers website source, all 32 referenced first-party images, 16 downloaded font files, a standalone frontend build, and Custom HTML/JS code for HighLevel **Sites → Websites/Funnels**.

It is a separate export of the approved site. The original Manus website, database, Git repository, domains and publication settings were not changed. No credentials or customer lead records are included.

## What to use

| Location | Contents |
| --- | --- |
| `client/`, `server/`, `shared/`, `drizzle/` | Complete application source and existing database migrations |
| `client/public/assets/media/` | 32 original image files, downloaded without resizing or recompression |
| `client/public/assets/fonts/` | 16 font files, CSS and original SIL Open Font Licenses |
| `asset-manifest.json` | Original image paths, local paths, sizes and SHA-256 hashes |
| `portable-site/` | Generated HTML for all 11 route states, assets, sitemap and robots file |
| `ghl/generated/` | Universal builder body block, route-specific head snippets and page manifest |
| `ghl/asset-urls.example.json` | Image/font URL mapping template for public HighLevel Media Storage URLs |
| `reference/third-party/` | Reference snapshots of publicly served Google Ads and Elfsight loader scripts |
| `.env.example`, `Dockerfile` | Secret-free template and container definition for a separate Node backend |

**The supplied builder blocks are setup drafts.** They need public image URLs and a functioning lead API origin before publication. The private GitHub repository is not a public asset host.

## HighLevel builder setup

HighLevel's ordinary page import does not import external websites or GitHub repositories. Use **Custom HTML/JS** elements on blank pages. This keeps the existing React design and interactions; it does not turn the site into native drag-and-drop GHL sections.

1. Download or clone this repository. Upload the images from `client/public/assets/media/` to **Media Storage**. All image files are below HighLevel's documented 100 MB image limit. Copy each public file URL.
2. Copy `ghl/asset-urls.example.json` to `ghl/asset-urls.json`. Enter the public URL for each image key. The generator can embed font files directly in CSS, so separate font uploads are optional. Use permanent public URLs, not private or expiring download links. Alternatively, host the exported assets on an HTTPS static asset host and use `--asset-base` below.
3. Deploy the original lead-processing application on a separate Node/MySQL host, following the backend section. Give it an HTTPS origin and configure `PUBLIC_FRONTEND_ORIGINS` for the exact published GHL website origin. No API token goes into the builder block.
4. Install dependencies and regenerate the blocks with the asset mapping and API origin:

   ```bash
   corepack enable
   corepack prepare pnpm@10.4.1 --activate
   pnpm install --frozen-lockfile
   pnpm build
   pnpm export:ghl --api-origin https://YOUR-LEAD-API-HOST.example
   ```

   For a common asset directory instead of per-file Media Storage URLs:

   ```bash
   pnpm export:ghl --asset-base https://YOUR-ASSET-HOST.example --api-origin https://YOUR-LEAD-API-HOST.example
   ```

   The asset host must serve paths such as `/assets/media/regal-hero-kitchen_b10a6be8.jpg`. A base with a directory prefix is also supported; keep the generated directory structure beneath it. Never insert tokens into these public URLs.

5. Create blank GHL pages using the exact paths listed below. Remove native section/row padding and use full-width layout. Paste the universal generated body block into one **Custom HTML/JS** element per page. Paste that page's head snippet into its head tracking/custom-code area. Use the exported title/description/keywords in native SEO fields if GHL creates its own head tags; avoid duplicate metadata. Do not install another copy of the Google Ads tag already included in the snippets.
6. Preview the published GHL draft before changing your domain. Check mobile spacing, all image URLs, before/after controls, first-form CTA jumps, reviews/map, and successful/failed submissions. GHL's code execution and CSS wrappers have not been tested inside your account. Its documentation recommends the `hydrationDone` event for custom code; the exported bootstrap listens for it. Disable **Optimize JavaScript** if it delays required code execution. Do not assume the visual editor canvas behaves like the published page.

If GHL rejects the inline block size, keep the exported bundle on an external static host and load it from the custom-code element, or rebuild the pages as native GHL elements. A private repository's raw URLs are not suitable public script URLs. No account, page, domain or production deployment was changed during this export.

## Routes to recreate

| Path | Page |
| --- | --- |
| `/` | Home |
| `/kitchens` | Kitchen remodeling |
| `/bathrooms` | Bathroom remodeling |
| `/sunrooms` | Sunrooms |
| `/room-additions` | Room additions |
| `/flooring` | Flooring |
| `/gallery` | Gallery |
| `/financing` | Financing |
| `/privacy-policy` | Privacy policy |
| `/success` | Saved-submission confirmation, noindex |
| `/404` | Not found, noindex |

Keep these exact canonical paths. The lead API validates the source and page path. Arbitrary GHL funnel paths or trailing-slash variants need an explicit reviewed mapping before use. Native GHL global navigation/footers should be removed when using the complete exported layout.

The source keeps unique titles, descriptions, six keyword phrases per route, canonical tags, social metadata and grounded JSON-LD. The homepage description remains 150 characters. The sitemap has nine indexable routes. Configure GHL's sitemap and actual HTTP 404 behavior separately; HTML files cannot set an HTTP status. The original server remains the authoritative implementation of those crawl rules. The body is client-rendered, not full body SSR.

## Backend hosting and lead preservation

Static GHL pages cannot run Express, tRPC, MySQL, screening, contact upserts or owner alerts. The complete backend source is retained, and the export adds a configurable public API origin and narrowly scoped CORS for `POST /api/trpc/leads.submit` only.

Use a new export-owned MySQL database. Configure secrets through the backend host's secret manager. Do not copy the original database credentials or run migrations against the original managed database.

```bash
pnpm install --frozen-lockfile
# Set DATABASE_URL securely for your NEW database, then review and apply existing migrations:
pnpm exec drizzle-kit migrate
pnpm build
pnpm start
```

The correct production entry is **`dist/index.js`**, built from **`server/_core/index.ts`**. Do not deploy `server/index.ts`; that is a static-only entry without the lead API. The runtime needs the full locked dependency set because the source imports Vite-related modules. The supplied Dockerfile keeps those dependencies. `/healthz` reports process readiness, not confirmed database or CRM delivery.

Set `GHL_PRIVATE_INTEGRATION_TOKEN` and `GHL_LOCATION_ID` server-side. The contact project-type, project-description and Intro Hook custom fields must exist and use text-compatible types. Their optional mapping names appear in `.env.example`. No original credential value is bundled.

The existing flow is preserved: durable save-first capture, UUID duplicate suppression, spam/job-seeker screening, personalized Intro Hook with safe fallback, direct GHL contact/note synchronization and independent owner-alert status recording. API/storage failures must not return false success. Unconfigured builder forms show a setup error and do not navigate to `/success`.

**Manus-specific services need separate provisioning.** The original owner-alert endpoint, Forge AI, generic storage helpers and admin OAuth cannot be assumed portable to an external host. Their implementations are included, but copying source does not grant external service access. AI has a safe project-type fallback. Owner alerts require authorized compatible service access or a separately approved notification adapter before you can claim equivalent delivery. Do not repoint a shared Forge URL to an ordinary AI provider; the notification and storage contracts differ. Public lead submission does not require admin OAuth.

The retained implementation has browser submission retries with UUID reuse while the form remains mounted. It does not have a durable automatic CRM/alert redelivery worker, and submitting the same saved UUID does not retry those external deliveries. Existing success-page conversion behavior is retained; loading that page alone is not proof of database or CRM delivery.

Do not replace these forms with native GHL forms unless you deliberately choose a different lead-processing workflow. That would bypass the preserved screening, hook, storage and notification code. Review the privacy policy after choosing the final hosting and notification providers.

## Local preview and rebuild

```bash
pnpm install --frozen-lockfile
pnpm dev
```

The Node development server serves all original clean URLs and local assets. Do not open generated HTML with `file://`; use HTTP hosting. Static hosts need clean-URL rewrites to serve nested HTML without changing the route seen by React. `pnpm build:ghl` creates setup drafts for inspection. Use `pnpm export:ghl` with real public configuration for launch-ready output.

```bash
pnpm check
pnpm test
pnpm build
```

Live integration tests are opt-in and must not be enabled against the original systems. No real form, CRM, notification or Ads conversion was submitted during this export.

## Asset coverage and live dependencies

All 32 first-party images referenced by the approved application/SEO source were downloaded byte-for-byte. This includes the emblem, original JPG service imagery, all kitchen and bathroom before/after pairs, and the three new-service images. Google Fonts are downloaded locally with their licenses.

Google Maps and its map tiles, Google Ads network operations, and Elfsight reviews/profile photos/provider-loaded dependencies remain live third-party services. The two loader-script snapshots are reference archives only. Production keeps the provider-hosted scripts; frozen copies do not recreate current reviews, map imagery or ad reporting. No browser was used to capture dynamically loaded third-party media.

## Official HighLevel references

- [Website/funnel import limitations](https://help.gohighlevel.com/support/solutions/articles/48001209319-converting-funnels-and-websites-with-the-new-import-feature)
- [Custom code and the hydrationDone event](https://help.gohighlevel.com/support/solutions/articles/155000002421-hydration-event-in-custom-code-in-funnels)
- [Media Storage formats and limits](https://help.gohighlevel.com/support/solutions/articles/48001216629-media-storage-file-types-limits-advanced-features)
- [WordPress Custom HTML Pages](https://help.gohighlevel.com/support/solutions/articles/155000006571-wordpress-custom-html-pages) — a different hosting product; single HTML uploads, 5 MB limit and absolute asset URLs

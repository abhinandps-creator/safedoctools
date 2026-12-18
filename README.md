# SafeDocTools

Static, browser-first document utility website intended for GitHub + Cloudflare Pages.

## Deploy
1. Create a GitHub repository and upload the contents of this folder to the repository root.
2. In Cloudflare Pages, connect the repository.
3. Framework preset: **None**. Build command: leave empty. Build output directory: `.` (the repository root).
4. Deploy. The site will first be available on a `pages.dev` hostname.
5. Purchase `safedoctools.online`, add it in Cloudflare Pages → Custom domains, and follow the DNS instructions.
6. Once the custom domain is active, verify canonical URLs, sitemap and robots.txt.

## Local preview
Run a static server from this directory, for example `python -m http.server 8080`, then visit http://localhost:8080. Service workers require localhost or HTTPS.

## Privacy notes
There is no application upload endpoint or backend. Optional modules are fetched from jsDelivr when selected. The app may store local preferences and processed outputs in browser storage. This does not mean the website can control browser extensions, OS backups, downloads or device compromise.

## Important feature status
The core image canvas flow, target-size search, JPEG/PNG DPI metadata insertion, image re-encoding, local IndexedDB history, drag/drop, clipboard paste, theme, PWA shell and static SEO/legal pages are implemented as a starter release. Some advanced workflows (multi-file PDF ordering, interactive PDF redaction rectangles, robust crop/pinch UI, AI background segmentation, complete passport preset catalogue, and full batch conversion) are not yet production-complete. Do not advertise those as fully working until they are implemented and tested on target devices. The PDF rasterization workflow currently exports pages as images; the redaction control is not an interactive secure redaction editor.

## Security and compliance
- No third-party advertising script is currently included in the published HTML. Keep ad placeholders inert unless a vetted provider, privacy disclosure and applicable consent controls are deliberately configured.
- Review third-party CDN versions, integrity strategy, license obligations and offline caching before production.
- Add a certified consent-management platform if serving personalized ads in regions where required.
- AdSense approval is determined by Google and cannot be guaranteed by this codebase.
- Have privacy policy, terms and disclaimer reviewed for the jurisdictions and business model where the site operates.
- Verify exam and visa dimensions against official current notifications.
- Test output files with target portals before relying on them.

## Preset disclaimer
All presets are illustrative starting values and must be checked against the latest official application instructions.

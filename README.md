<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/brand/header-dark.svg">
  <img alt="regularcv — Local-first CV builder with 104 printable, interactive, and generative layouts" src="assets/brand/header-light.svg" width="100%">
</picture>

<p align="left">
  <a href="https://regularcv.com"><strong>Live demo: regularcv.com</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/sipyourdrink-ltd/regularcv/actions/workflows/ci.yml"><img src="https://github.com/sipyourdrink-ltd/regularcv/actions/workflows/ci.yml/badge.svg" alt="CI" valign="middle"></a>
  &nbsp;
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-873A08" alt="Apache-2.0 License" valign="middle"></a>
</p>

Interactive CV builder behind [regularcv.com](https://regularcv.com): import your CV locally in the browser, preview 104 layouts with live watermarks, and download a clean self-contained HTML file via a single-use email link.

The complete builder interface is available in English (`/`), Russian (`/ru/`), Simplified Chinese (`/zh-hans/`) and Hindi (`/hi/`). Language links work without JavaScript; with JavaScript they keep the current step and unsaved form values in memory. CV content is never translated or saved by switching language. Opening or remounting the gallery uses the existing same-origin preview flow. Sample CVs, template names/descriptions, legal and download pages, server responses and download emails remain English; the localized interface states this boundary before import or submission. Technical import failures retain their original diagnostic after a localized explanation marked EN.

`npm run build` verifies the committed SEO snapshot and all four message catalogs, generates the three localized HTML entry documents, then builds all four homes. Generated entries are ignored; edit `apps/builder/src/locales/` and the English source instead. `npm test` checks catalogs, protected dynamic values and metadata in addition to the existing application tests. `scripts/locales_browser.py` checks all four languages at four widths in Chromium, Firefox and WebKit under the application's CSP; it serves the built UI with local synthetic API fixtures and never sends real emails. Set `AXE_PATH` to a local `axe-core/axe.min.js` to additionally scan all four builder states in each language for WCAG A/AA issues. Results and screenshots are written to the ignored `.checks/locales/` directory.

## What it does

- **Local import in the browser:** paste plain text, drop a PDF (parsed client-side via `pdfjs-dist`), upload a [JSON Resume v1](https://jsonresume.org/schema/) file, or drop a LinkedIn data-export ZIP (parsed client-side via native `DecompressionStream`). Nothing is uploaded during editing.
- **104 public layouts:** 30 static A4 layouts (starting with a clean `Plain CV`, plus 12 editorial posters, 12 archival plates, and 5 illustrated parody plates), 14 interactive/animated layouts (vol. 3), 30 `CVView`-native animated, still, and game layouts (vol. 4), and 30 original kinetic worlds (Thirty Worlds / vol. 5).
- **Fact-checked `CVView` schema:** flags invented percentages, star ratings, or missing role metadata without silently mutating overlapping career dates or independent (`org: null`) work.
- **Watermarked live preview:** previews render inside a sandboxed `iframe` with `PREVIEW · regularcv.com` overlays, masked contact details, canvas stamping, and print disabled.
- **Single-use download link:** requesting a download stores the draft in Cloudflare KV (24-hour TTL), hashes a random 32-byte link token with `SHA-256` (15-minute TTL, single use), and sends the link by email via Resend. Opening the link burns the token and sets a 30-minute `HS256`-signed session cookie (`HttpOnly; Secure; SameSite=Lax`) to unlock clean exports.
- **Offline-ready exports:** download a single self-contained `.html` file (zero external font or network requests, opens directly from `file://`), a JSON Resume v1 `.json` file, or a deterministic `.recipe.json` with SHA-256 verification.

## Layout gallery sample

All 104 templates render from the same typed `CVView` payload (shown below with the built-in synthetic fixture `SAMPLE_SYNTHETIC_CV`):

| Plain CV (`plain`) | Suprematism (`suprematism`) | Uranographia (`uranographia`) |
| :---: | :---: | :---: |
| <img src="assets/previews/plain.webp" alt="Plain CV layout preview" width="260"> | <img src="assets/previews/suprematism.webp" alt="Suprematist Composition layout preview" width="260"> | <img src="assets/previews/uranographia.webp" alt="Uranographia layout preview" width="260"> |
| Classic serif baseline · zero ornament | Editorial poster · geometric A4 | Archival celestial star-chart plate |

| Bayeux Tapestry (`bayeux-embroidery`) | 303 Acid Line (`vol3-d02-acid-line`) | Numbers Station (`vol4-d15-numbers-station`) |
| :---: | :---: | :---: |
| <img src="assets/previews/bayeux-embroidery.webp" alt="Bayeux Tapestry layout preview" width="260"> | <img src="assets/previews/vol3-d02-acid-line.webp" alt="303 Acid Line layout preview" width="260"> | <img src="assets/previews/vol4-d15-numbers-station.webp" alt="Numbers Station layout preview" width="260"> |
| Three-band linen chronicle · static A4 | Interactive TB-303 step sequencer · vol. 3 | Shortwave cipher receiver · vol. 4 |

## Thirty Worlds: 30 kinetic scenes

**For job applications, we recommend Plain CV.** The themed layouts are for portfolios, personal sharing and creative contexts.

Your CV becomes the contents of a peculiar machine, collection, expedition or performance. A cat runs the library; a locomotive delivers the career record; probes replicate through a star chart; an ENIAC patchbay lights its valves; a duet revolves on a revue stage. Each scene has its own composition, continuous motion and a control that changes the scene.

| Worlds | Scenes |
| --- | --- |
| Machines and transmissions | Steam Night Mail · Difference Engine · ENIAC Patchbay · Pneumatic Post · Cipher Bureau · Clockmaker’s Bench |
| Outward journeys | Von Neumann Nursery · Voyager / Golden Record · Glider Flight Card · Lunar Lander Checklist · Submarine Watch · Weather Balloon Notebook |
| Peculiar living systems | Cat Library · Tide Pool Census · Mycelium Exchange · Bee Dance Fieldbook · Coral City · Migration Passport · Seed Vault |
| Performances and materials | Berry Sisters / Hava Nagila · Jacquard Loom · Tea Ceremony · Glassblower Ledger · Apothecary Cabinet · Kite Festival · Monsoon Observatory · Pottery Kiln · Letterpress Specimen · Paper Lantern Festival · Soap Bubble Laboratory |

Pause the motion at any time. Reduced-motion preferences start the scene still. The supplied CV facts stay selectable and readable; printing uses a separate complete reading layout that can continue across pages. All scenes work offline with original vector artwork and system fonts. Existing preview contact masking and watermarks remain in place.

The Berry Sisters / Hava Nagila scene uses original revue and circle-dance geometry, without recordings, lyrics, cover art or implied endorsement.

[Download the interactive 30-scene demo](docs/demos/thirty-worlds.html) and open it locally. It contains a synthetic CV and works offline; use each scene's own controls to change its state or pause it.

![Six actual browser-rendered scenes in motion](docs/assets/thirty-worlds-motion.gif)

The motion preview samples browser animation timelines and real button clicks. It is a short montage, not a real-time screen recording.

![Thirty Worlds: thirty distinct kinetic artifacts](docs/assets/thirty-worlds-contact-sheet.webp)

[Design and verification contract](docs/design/thirty-worlds.md) · [Rework review and receipts](docs/review/thirty-worlds-20261209/README.md)

## Privacy

- **During editing:** your CV stays in browser memory and is written to `localStorage` (`regularcv_cv_draft_v1`) only if you click *Save draft in browser*. The server receives nothing until you request a preview or a download link.
- **On preview:** the Cloudflare Worker renders the watermarked preview in memory and does not persist your draft.
- **On download link:** your CV draft is stored as JSON in Cloudflare KV for up to 24 hours; the single-use email link token is stored only as a `SHA-256` hash for up to 15 minutes and deleted on use. Your email address is used only to send that link via [Resend](https://resend.com). Clicking *Forget me* / *Forget everything* deletes the draft and session immediately.
- **Bot check (only if the operator turns it on):** the download-link step loads Cloudflare Turnstile from `challenges.cloudflare.com`; the Worker sends the one-time token and your IP address to Cloudflare to verify it and stores neither. See [Bot check (Cloudflare Turnstile)](#bot-check-cloudflare-turnstile).

## Architecture

| Component | Path | Responsibility |
| --- | --- | --- |
| Schema & fact rules | `packages/schema` | `CVView` types, JSON Resume v1 `toView`/`fromView`, slot `fit()`, fact checks, HTML escaping |
| Client importers | `packages/importers` | Browser-pure plain text, PDF, JSON Resume, and LinkedIn ZIP parsers |
| Template engine | `packages/templates` | 104 layout renderers (`src/static/layouts/*`, `vol3-renderer.ts`, `vol4-renderer.ts`), catalog metadata (`catalog.ts`), preview watermarker (`watermark.ts`), standalone HTML wrapper (`document-renderer.ts`) |
| Builder SPA | `apps/builder` | Vite + TypeScript UI (`import-step`, `edit-step`, `gallery-step`, `export-step`, `legal-pages`) |
| Edge Worker | `worker` | Cloudflare Worker serving static assets, `POST /api/preview`, `POST /api/link`, `GET /dl/:token`, `GET /api/export`, `DELETE /api/session`, KV draft/token/session store, Durable Object rate limiter (`RateLimiterDO`), Resend mailer |

## Local development

Requires Node.js 22+ and npm.

```bash
npm ci
npm test
npm run typecheck
npm run build
```

To run the full local flow (including `POST /api/link` printing the `/dl/<token>` link to the terminal and signing download sessions without a Resend API key), create a gitignored `.dev.vars` file. The printed link carries the host from `routes` in `wrangler.toml`; open its `/dl/<token>` path on `http://localhost:8787`:

```dotenv
DEV_MODE=1
JWT_SHARED_SECRET=dev-secret-at-least-16-chars
```

Then start the Worker + built SPA locally with Wrangler:

```bash
npx wrangler dev
```

Or pass the variables inline without `.dev.vars`:

```bash
npx wrangler dev --var DEV_MODE:1 --var JWT_SHARED_SECRET:dev-secret-at-least-16-chars
```

To regenerate the brand headers, `1280×640` social preview (`assets/brand/banner.png`), and WebP template previews from `SAMPLE_SYNTHETIC_CV` (requires headless Chrome/Chromium and `cwebp`):

```bash
npm run generate:media
```

To regenerate the 12 home-page carousel thumbnails (`apps/builder/public/samples/<id>.webp`, layouts listed in `apps/builder/src/sample-carousel-data.ts`) from the same fixture (same requirements):

```bash
npm run generate:thumbs
```

To regenerate the favicon and app-icon set and `site.webmanifest` in `apps/builder/public/` from the SVG source in `apps/builder/scripts/generate-icons.mjs` (requires `rsvg-convert` and ImageMagick `magick`; re-runs are byte-identical):

```bash
npm run generate:icons
```

## Deploy your own instance

1. **Create a Cloudflare KV namespace:**
   ```bash
   npx wrangler kv namespace create CV_KV
   npx wrangler kv namespace create CV_KV --preview
   ```
2. **Configure `wrangler.toml`:** replace `YOUR_CLOUDFLARE_ACCOUNT_ID`, `YOUR_KV_NAMESPACE_ID`, `YOUR_KV_PREVIEW_ID`, `routes` (`custom_domain = true`), `APP_ORIGIN`, and `MAIL_FROM` with your own account and domain values.
3. **Set Worker secrets:**
   ```bash
   npx wrangler secret put JWT_SHARED_SECRET
   npx wrangler secret put RESEND_API_KEY
   ```
4. **Update legal pages & site branding:** fill in your own operator name, domain, and sender address (`OPERATOR_NAME`, `OPERATOR_DOMAIN`) in `apps/builder/src/components/legal-pages.ts`. If you are hosting under your own domain, also update the default `regularcv.com` branding strings: the page title, brand mark, and gallery copy in `apps/builder/index.html`, `apps/builder/src/main.ts`, and `apps/builder/src/components/gallery-step.ts`; the app name in `apps/builder/public/site.webmanifest` and the icon glyph, both written by `apps/builder/scripts/generate-icons.mjs` (`npm run generate:icons`); the source-code links (the footer `Source` link in `apps/builder/src/main.ts` and `GITHUB_REPO_URL` in `apps/builder/src/components/import-step.ts`) if you publish your own fork; the preview watermark and masked contact address in `packages/templates/src/watermark.ts`, `document-renderer.ts`, and `vol4-renderer.ts`; the mail sender and subject in `worker/src/email.ts`, the service name in `worker/src/index.ts`, and the token issuer in `worker/src/jwt.ts`. `grep -rn 'regularcv' apps packages worker` lists every occurrence, including test fixtures.
5. **Optional bot check:** to require a Cloudflare Turnstile token on `POST /api/link`, follow [Bot check (Cloudflare Turnstile)](#bot-check-cloudflare-turnstile) before you build.
6. **Build and deploy:**
   ```bash
   npm run build
   npx wrangler deploy
   ```

## Bot check (Cloudflare Turnstile)

The "send download link" step (`POST /api/link`) can require a [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/) token. It is off by default: `apps/builder/.env.production` ships an empty `VITE_TURNSTILE_SITE_KEY`, so the page never loads `challenges.cloudflare.com` and sends no token, and the Worker skips verification while `TURNSTILE_SECRET_KEY` is unset.

To turn it on:

1. **Create the widget:** in the Cloudflare dashboard, add a Turnstile widget for your hostname and set its mode to **Managed**. The client renders it with `appearance: "interaction-only"`, so most visitors see nothing; when Cloudflare is unsure about a visitor it shows a checkbox, and the step gives the visitor up to 5 minutes to tick it (15 seconds otherwise). The client turns off Turnstile's automatic retry and token refresh, so every check is one the visitor started by sending the form. Invisible mode also works with this client, but Cloudflare then never shows a checkbox, even for a visitor it is unsure about.
2. **Build with the site key.** Vite inlines it at build time. Set it in the build environment or in a gitignored `apps/builder/.env.production.local`, and keep the committed `.env.production` empty (a test checks that):
   ```bash
   VITE_TURNSTILE_SITE_KEY=<your-site-key> npm run build
   ```
3. **Give the Worker the secret key:**
   ```bash
   npx wrangler secret put TURNSTILE_SECRET_KEY
   ```
4. **Set the expected hostname:** set `TURNSTILE_EXPECTED_HOSTNAME` in `wrangler.toml` `[vars]` to the hostname the widget runs on, without scheme (replace the `your-domain.example` placeholder). The Worker rejects tokens that siteverify reports for any other hostname; an empty value skips this check. It takes one hostname: the sample `routes` also bind `www.your-domain.example`, so redirect `www.` to the apex or drop that route, or link requests sent from `www.` get `403`.
5. **Deploy:** `npx wrangler deploy`.

Set both halves together: with the secret but a build without a site key, every link request gets `403`; with a site key but no secret, the Worker ignores the token.

With the secret set, the Worker checks the token before any rate-limit, KV or email work. A missing, oversized or rejected token gets `403`: rejected means siteverify says `success: false`, names a different hostname, or reports an action other than `link`. If siteverify is unreachable, answers with a non-200 status, or takes longer than 8 seconds, the request fails closed with `503`. The Worker sends the token and the client IP address to siteverify and stores neither. The Turnstile paragraph on `/privacy` and the bot-check sentence on the link step appear only in builds with a site key.

The SPA Content-Security-Policy (`apps/builder/public/_headers` and `CSP_SPA` in `worker/src/security.ts`) allows `https://challenges.cloudflare.com` in `script-src` and `frame-src`, so turning the check on needs no CSP change. A build without a site key never requests that origin. If you will never use Turnstile, you can remove it from both files and from the CSP assertions in `worker/src/__tests__/worker.test.ts`.

To try it locally, use Cloudflare's [test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/): build with `VITE_TURNSTILE_SITE_KEY=1x00000000000000000000AA` (always passes; `3x00000000000000000000FF` forces the checkbox), then add to `.dev.vars`:

```dotenv
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
TURNSTILE_EXPECTED_HOSTNAME=example.com
```

Test secret keys report `example.com` as the hostname and no action. The Worker accepts a missing action only from these test secrets; with a real secret, siteverify must echo action `link`.

## License

[Apache-2.0](LICENSE)

Author: [Alex Chernysh](https://github.com/chernistry)

## Page metadata

[Refresh and verify the committed page metadata snapshot](docs/seo-snapshot.md).

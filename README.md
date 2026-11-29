# regularcv

Interactive CV builder behind [regularcv.com](https://regularcv.com): import your CV locally in the browser, preview 69 layouts with live watermarks, and download a clean self-contained HTML file via a single-use email link.

## What it does

- **Local import in the browser:** paste plain text, drop a PDF (parsed client-side via `pdfjs-dist`), upload a [JSON Resume v1](https://jsonresume.org/schema/) file, or drop a LinkedIn data-export ZIP (parsed client-side via `fflate`). Nothing is uploaded during editing.
- **69 layouts:** 25 static A4 layouts (starting with a clean `Plain CV`), 14 interactive/animated layouts (vol. 3), and 30 `CVView`-native animated, still, and game layouts (vol. 4).
- **Watermarked live preview:** previews render inside a sandboxed `iframe` with `PREVIEW · regularcv.com` overlays, masked contact details, canvas stamping, and print disabled.
- **Single-use download link:** requesting a download stores the draft in Cloudflare KV (24-hour TTL), hashes a random link token with `SHA-256` (15-minute TTL, single use), and sends the link by email via Resend. Opening the link burns the token and sets a 30-minute `HS256`-signed session cookie (`HttpOnly; Secure; SameSite=Lax`) to unlock clean exports.
- **Offline-ready exports:** download a single self-contained `.html` file (zero external font or network requests, opens directly from `file://`), a JSON Resume v1 `.json` file, or a deterministic `.recipe.json` with SHA-256 verification.

## Privacy

- **During editing:** your CV stays in browser memory and is written to `localStorage` (`regularcv_cv_draft_v1`) only if you click *Save draft in browser*. The server receives nothing until you request a preview or a download link.
- **On preview:** the Cloudflare Worker renders the watermarked preview in memory and does not persist your draft.
- **On download link:** your CV draft is stored as JSON in Cloudflare KV for up to 24 hours; the single-use email link token is stored only as a `SHA-256` hash for up to 15 minutes and deleted on use. Your email address is used only to send that link via [Resend](https://resend.com). Clicking *Forget me* / *Forget everything* deletes the draft and session immediately.

## Architecture

| Component | Path | Responsibility |
| --- | --- | --- |
| Schema & fact rules | `packages/schema` | `CVView` types, JSON Resume v1 `toView`/`fromView`, slot `fit()`, fact checks |
| Client importers | `packages/importers` | Plain text, PDF, JSON Resume, and LinkedIn ZIP parsers (browser-side) |
| Template engine | `packages/templates` | 69 layout renderers (static + vol. 3 + vol. 4), preview watermarker, HTML document builder |
| Builder SPA | `apps/builder` | Vite + TypeScript UI (Import → Edit → Gallery → Download) |
| Edge Worker | `worker` | Cloudflare Worker serving static assets, `POST /api/preview`, `POST /api/link`, `GET /dl/:token`, `GET /api/export`, `DELETE /api/session`, KV draft/token/session store, Durable Object rate limiter (`RateLimiterDO`), Resend mailer |

## Local development

Requires Node.js 22+ and npm.

```bash
npm ci
npm test
node --test packages/templates/static/golden.test.ts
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
4. **Update legal pages & site branding:** fill in your own operator name, domain, and sender address (`OPERATOR_NAME`, `OPERATOR_DOMAIN`) in `apps/builder/src/components/legalPages.ts`. If you are hosting under your own domain, also update the default `regularcv.com` branding strings: the page title, brand mark and gallery copy in `apps/builder/index.html`, `apps/builder/src/main.ts` and `apps/builder/src/components/galleryStep.ts`; the preview watermark and masked contact address in `packages/templates/src/harness-shared.ts`, `vol3-renderer.ts` and `vol4-renderer.ts`; the mail sender and subject in `worker/src/email.ts`, the service name in `worker/src/index.ts` and the token issuer in `worker/src/jwt.ts`. `grep -rn 'regularcv' apps packages worker` lists every occurrence, including test fixtures.
5. **Build and deploy:**
   ```bash
   npm run build
   npx wrangler deploy
   ```

## License

[Apache-2.0](LICENSE)

Author: Alex Chernysh

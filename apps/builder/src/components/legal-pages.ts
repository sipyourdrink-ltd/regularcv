import { getTurnstileSiteKey } from "../turnstile.js";

/** Shown only in builds with VITE_TURNSTILE_SITE_KEY set; without it the page never loads Turnstile. */
const TURNSTILE_PRIVACY_HTML =
  '<p>On the download-link step, the page loads Cloudflare Turnstile from <code>challenges.cloudflare.com</code>. It runs a check to tell people from bots. Usually you see nothing; if Cloudflare is unsure, it may ask you to tick a box. There is no puzzle. Cloudflare processes your IP address and browser signals for it under its <a href="https://www.cloudflare.com/turnstile-privacy-policy/" target="_blank" rel="noopener">Turnstile Privacy Addendum</a>. The Worker sends the one-time token and your IP address to Cloudflare to verify it and stores neither. Turnstile is not loaded on any other step.</p>';

export function renderPrivacyPage(container: HTMLElement): void {
  const turnstileOn = Boolean(getTurnstileSiteKey());
  container.innerHTML = `
    <div class="card legal-card">
      <h1>Privacy — in plain words</h1>
      <p>This instance is operated by <strong>Alex Chernysh (Sip Your Drink — unincorporated studio name, Haifa, Israel)</strong>. No accounts, no advertising, no tracking cookies, and no usage analytics. Two outside services see some data: <strong>Cloudflare</strong> (${turnstileOn ? "hosting and the bot check" : "hosting"}) and <strong>Resend</strong> (sending the download-link email). Details below.</p>
      <h2>1. Importing &amp; editing</h2>
      <p>Plain text, JSON Resume, PDF, and LinkedIn ZIP parsing happen locally inside your browser. Your CV stays in browser memory unless you click <em>Save draft in browser</em> (that uses your browser's localStorage on this device; <em>Forget everything</em> wipes it).</p>
      <h2>2. Live previews</h2>
      <p>When you open a layout preview, your current draft is sent to the server (a Cloudflare Worker) to render a watermarked preview. The preview is built in memory and not saved.</p>
      <h2>3. Download links (what is stored and for how long)</h2>
      <p>When you request a clean download link, the server stores:</p>
      <ul>
        <li><strong>Your CV draft</strong> (the data you entered, including any contact details in it, plus chosen layout IDs and seed) in Cloudflare KV for up to <strong>24 hours</strong>, then it expires automatically.</li>
        <li><strong>Your email address</strong> together with a SHA-256 hash of the random link token, for up to <strong>15 minutes</strong>; deleted as soon as you click the link (single use). The raw link token is never stored.</li>
        <li><strong>A signed download session</strong> for <strong>30 minutes</strong>: an <code>HttpOnly; Secure; SameSite=Lax</code> cookie in your browser that contains your email address and draft ID, and a server record with a hash of your email.</li>
        <li><strong>Abuse counters</strong>: a SHA-256 hash of your email and of your IP address with a request count, deleted automatically after <strong>1 hour</strong>. A hash is not encryption: someone who already knows your address could match it.</li>
      </ul>
      <p>Your email address is used <strong>only</strong> to send your single-use download link via Resend from <code>hey@sipyourdrink.ltd</code> (contact &amp; support: <code>hey@sipyourdrink.ltd</code>). Resend keeps a record of the sent message (recipient, subject, delivery status) under its own retention policy. Your data is never sold, shared, or used for marketing email.</p>
      <h2>4. Cloudflare</h2>
      <p>Like any web host, Cloudflare processes your IP address and request headers to deliver the site and block attacks, and keeps aggregate traffic statistics. Cloudflare may also insert its own analytics script into pages; the Content-Security-Policy blocks it, so it does not load or run.</p>
      ${turnstileOn ? TURNSTILE_PRIVACY_HTML : ""}
      <h2>5. Deleting your data immediately</h2>
      <p>Click <strong>Forget me</strong> on the Download page (or <strong>Forget everything</strong> in the editor) to delete your draft and session right away and clear your cookie and localStorage. Abuse counters cannot be deleted by hand; they expire within an hour.</p>
      <p style="margin-top:16px"><a class="btn" href="/" data-route="/">&larr; Back to builder</a></p>
    </div>
  `;
}

export function renderTermsPage(container: HTMLElement): void {
  container.innerHTML = `
    <div class="card legal-card">
      <h1>Terms of Use</h1>
      <p>This instance (operated by <strong>Alex Chernysh (Sip Your Drink — unincorporated studio name, Haifa, Israel)</strong>) is a CV layout builder that formats the facts you supply into standalone HTML, JSON Resume, and export recipe files.</p>
      <ul>
        <li><strong>Your content stays yours.</strong> You retain full ownership of any CV text and data you import and any files you export.</li>
        <li><strong>Accuracy is yours to check.</strong> Templates are designed not to invent metrics or employers, but you are responsible for verifying every exported CV before sending it to an employer.</li>
        <li><strong>Fair use &amp; limits.</strong> Download link requests are rate-limited (3 per email/hour, 10 per IP/hour), draft payloads are capped at 256 KB, and download sessions allow up to 60 exports in 30 minutes.</li>
        <li><strong>Provided as-is.</strong> The service is offered without warranty; drafts are ephemeral (24-hour TTL) and should not be used as your only backup.</li>
      </ul>
      <p style="margin-top:16px"><a class="btn" href="/" data-route="/">&larr; Back to builder</a></p>
    </div>
  `;
}

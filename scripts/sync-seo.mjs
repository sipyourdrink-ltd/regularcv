#!/usr/bin/env node
/**
 * Build-time sync of canonical SEO artifacts (`robots.txt`, `sitemap.xml`, `llms.txt`,
 * `ai.txt`, `og.png`, `shared-seo.json`, and `<head>` JSON-LD/OG block) from private
 * repo `sipyourdrink-ltd/seo` (zero CI secrets — committed snapshot used by default).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pubDir = path.join(root, 'apps/builder/public');
const indexHtmlPath = path.join(root, 'apps/builder/index.html');
const sharedJsonPath = path.join(root, 'apps/builder/src/shared-seo.json');
const SEO_REF = process.env.SEO_REF || '5bf93dc02547ce21799a66cfdad92a7eef8a64e3';
const localSeoRoot = process.env.SEO_LOCAL_DIR || null;

async function main() {
  if (process.env.SYNC_SEO !== '1' && fs.existsSync(sharedJsonPath)) {
    console.log('sync-seo: using committed snapshot (set SYNC_SEO=1 to refresh).');
    return;
  }
  if (!localSeoRoot) {
    console.error('sync-seo: SEO_LOCAL_DIR is required when SYNC_SEO=1 (set SEO_LOCAL_DIR=/path/to/seo).');
    process.exit(1);
  }
  const genUrl = pathToFileURL(path.join(localSeoRoot, 'generators/index.mjs')).href;
  const { buildSiteBundle, injectStaticHeadBlock, writeOgPng } = await import(genUrl);
  const bundle = buildSiteBundle('regularcv.com', { seoRoot: localSeoRoot });

  fs.mkdirSync(pubDir, { recursive: true });
  fs.writeFileSync(path.join(pubDir, 'robots.txt'), bundle.robotsTxt, 'utf8');
  fs.writeFileSync(path.join(pubDir, 'sitemap.xml'), bundle.sitemapXml, 'utf8');
  fs.writeFileSync(path.join(pubDir, 'llms.txt'), bundle.llmsTxt, 'utf8');
  fs.writeFileSync(path.join(pubDir, 'ai.txt'), bundle.aiTxt, 'utf8');
  writeOgPng(bundle.site, path.join(pubDir, 'og.png'));

  const sharedPayload = {
    source: 'sipyourdrink-ltd/seo',
    ref: SEO_REF,
    site: bundle.site.site,
    origin: bundle.site.origin,
    title: bundle.site.title,
    description: bundle.site.description,
    routes: bundle.site.routes,
  };
  fs.writeFileSync(sharedJsonPath, `${JSON.stringify(sharedPayload, null, 2)}\n`, 'utf8');

  const html = fs.readFileSync(indexHtmlPath, 'utf8');
  const nextHtml = injectStaticHeadBlock(html, bundle.site, bundle.entities);
  fs.writeFileSync(indexHtmlPath, nextHtml, 'utf8');
  console.log(`sync-seo: updated regularcv.com SEO snapshot from ${SEO_REF.slice(0, 8)}`);
}

main();

import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const sitemapPath = path.join(root, 'public', 'sitemap.xml');
const statusOutPath = path.join(root, 'docs', 'seo-indexing-status.json');
const today = new Date().toISOString().slice(0, 10);

const sitemapRaw = fs.readFileSync(sitemapPath, 'utf8');
const urls = Array.from(sitemapRaw.matchAll(/<loc>\s*(.*?)\s*<\/loc>/g), (m) => m[1].trim()).filter(Boolean);

// 1. Refresh <lastmod> dates in sitemap.xml so crawlers detect daily freshness
const updatedSitemap = sitemapRaw.replace(/<lastmod>.*?<\/lastmod>/g, `<lastmod>${today}</lastmod>`);
if (updatedSitemap !== sitemapRaw) {
  fs.writeFileSync(sitemapPath, updatedSitemap, 'utf8');
  console.log(`[seo-index] Updated ${urls.length} sitemap <lastmod> dates to ${today}.`);
}

// 2. Verify live HTTP status for every sitemap URL
const urlChecks = [];
for (const url of urls) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(url, { method: 'GET', redirect: 'follow', signal: controller.signal });
    clearTimeout(timer);
    const html = res.ok ? await res.text() : '';
    const canonicalMatch = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
    const actualCanonical = canonicalMatch ? canonicalMatch[1].trim() : null;
    const expectedCanonical = url;
    const canonicalMatches = actualCanonical === expectedCanonical;
    urlChecks.push({ url, status: res.status, ok: res.ok, canonical: actualCanonical, canonicalMatches });
  } catch (err) {
    urlChecks.push({ url, status: 0, ok: false, error: err?.message || 'Fetch error' });
  }
}

const healthyUrls = urlChecks.filter((c) => c.ok).map((c) => c.url);
const failedUrls = urlChecks.filter((c) => !c.ok);
console.log(`[seo-index] Live URL health: ${healthyUrls.length}/${urls.length} OK`);

// 3. Submit healthy URLs to IndexNow (Bing / Yandex / ecosystem) when INDEXNOW_KEY is configured
let indexNowStatus = 'skipped (no INDEXNOW_KEY)';
const indexNowKey = (process.env.INDEXNOW_KEY || '').trim();
if (indexNowKey && healthyUrls.length > 0) {
  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: 'codesnstack.com',
        key: indexNowKey,
        keyLocation: `https://codesnstack.com/${indexNowKey}.txt`,
        urlList: healthyUrls,
      }),
    });
    indexNowStatus = `HTTP ${res.status}`;
    console.log(`[seo-index] IndexNow submission: ${indexNowStatus}`);
  } catch (err) {
    indexNowStatus = `error: ${err?.message || err}`;
    console.warn('[seo-index] IndexNow error:', indexNowStatus);
  }
}

// 4. Write status report
fs.mkdirSync(path.dirname(statusOutPath), { recursive: true });
fs.writeFileSync(
  statusOutPath,
  JSON.stringify(
    {
      date: today,
      checkedAt: new Date().toISOString(),
      totalUrls: urls.length,
      healthyCount: healthyUrls.length,
      failedCount: failedUrls.length,
      indexNowStatus,
      googleNote:
        'Google crawls sitemap.xml automatically via Search Console (no anonymous ping endpoint since 2023).',
      results: urlChecks,
    },
    null,
    2
  ),
  'utf8'
);

if (failedUrls.length > 0) {
  console.warn('[seo-index] Unreachable URLs:', JSON.stringify(failedUrls));
}

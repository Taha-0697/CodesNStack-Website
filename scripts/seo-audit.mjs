import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const errors = [];
const warnings = [];

const read = (relPath) => fs.readFileSync(path.join(root, relPath), 'utf8');
const exists = (relPath) => fs.existsSync(path.join(root, relPath));

if (!exists('index.html')) {
  errors.push('Missing index.html');
} else {
  const html = read('index.html');
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  if (!titleMatch) errors.push('Missing <title> in index.html');
  else if (titleMatch[1].length > 90) warnings.push(`<title> is ${titleMatch[1].length} chars (aim for <= 70-90)`);

  if (!/meta\s+name=["']description["']/i.test(html)) {
    errors.push('Missing meta description in index.html');
  }
  if (!/link\s+rel=["']canonical["']/i.test(html)) {
    errors.push('Missing canonical link in index.html');
  }
  if (!/og:title/i.test(html) || !/og:description/i.test(html)) {
    errors.push('Missing Open Graph tags in index.html');
  }
  if (html.includes('+1-800-CODESNSTACK')) {
    errors.push('Placeholder telephone (+1-800-CODESNSTACK) still present in index.html');
  }
  if (!html.includes('+96874198879')) {
    warnings.push('Business phone +96874198879 not found in index.html JSON-LD');
  }

  const ldMatch = html.match(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!ldMatch) {
    errors.push('Missing JSON-LD structured data in index.html');
  } else {
    try {
      const parsed = JSON.parse(ldMatch[1]);
      if (!parsed['@type'] || !parsed.name || !parsed.url) {
        errors.push('JSON-LD missing required @type, name, or url');
      }
    } catch (err) {
      errors.push(`Invalid JSON-LD syntax: ${err.message}`);
    }
  }
}

if (!exists('public/robots.txt')) {
  errors.push('Missing public/robots.txt');
} else {
  const robots = read('public/robots.txt');
  if (!robots.includes('Sitemap:')) warnings.push('public/robots.txt missing Sitemap directive');
}

if (!exists('public/sitemap.xml')) {
  errors.push('Missing public/sitemap.xml');
} else {
  const sitemap = read('public/sitemap.xml');
  const sitemapUrls = Array.from(sitemap.matchAll(/<loc>\s*(.*?)\s*<\/loc>/g), (match) => match[1]);
  const locCount = sitemapUrls.length;
  if (locCount < 5) warnings.push(`public/sitemap.xml has only ${locCount} URLs`);

  const canonicalPaths = new Set();
  for (const sitemapUrl of sitemapUrls) {
    try {
      const parsed = new URL(sitemapUrl);
      if (parsed.origin !== 'https://codesnstack.com') {
        errors.push(`Sitemap URL must use https://codesnstack.com: ${sitemapUrl}`);
      }
      if (canonicalPaths.has(parsed.pathname)) {
        errors.push(`Duplicate sitemap path: ${parsed.pathname}`);
      }
      canonicalPaths.add(parsed.pathname);
    } catch {
      errors.push(`Invalid sitemap URL: ${sitemapUrl}`);
    }
  }

  if (!exists('src/utils/seoManager.ts')) {
    errors.push('Missing route SEO metadata in src/utils/seoManager.ts');
  } else {
    const seoSource = read('src/utils/seoManager.ts');
    const routeBlocks = Array.from(
      seoSource.matchAll(/^\s*(?:'([^']+)'|([\w-]+)):\s*\{([\s\S]*?)^\s*\},?/gm),
      (match) => ({ name: match[1] || match[2], body: match[3] })
    );
    if (routeBlocks.length === 0) {
      errors.push('No route entries found in src/utils/seoManager.ts');
    }
    for (const route of routeBlocks) {
      const title = route.body.match(/title:\s*'([^']*)'/);
      const description = route.body.match(/description:\s*'([^']*)'/);
      const canonicalPath = route.body.match(/canonicalPath:\s*'([^']*)'/);
      if (!title || !description || !canonicalPath) {
        errors.push(`Route "${route.name}" is missing a title, description, or canonical path`);
        continue;
      }
      if (!title[1].trim()) errors.push(`Route "${route.name}" has an empty SEO title`);
      if (!description[1].trim()) errors.push(`Route "${route.name}" has an empty SEO description`);
      if (description[1].length > 160) {
        warnings.push(`Route "${route.name}" SEO description is ${description[1].length} chars (aim for <= 160)`);
      }
      if (!/noindex/i.test(route.body) && !canonicalPaths.has(canonicalPath[1])) {
        errors.push(`Indexable route "${route.name}" canonical path ${canonicalPath[1]} is missing from the sitemap`);
      }
    }
    console.log(`Checked route metadata for ${routeBlocks.length} routes against ${locCount} sitemap URLs.`);
  }
}

console.log('=== CodesNStack SEO Audit ===');
if (warnings.length > 0) {
  console.log('Warnings:');
  for (const w of warnings) console.log(`  [WARN] ${w}`);
}
if (errors.length > 0) {
  console.error('Errors:');
  for (const e of errors) console.error(`  [ERR] ${e}`);
  process.exit(1);
}
console.log('PASS: All technical SEO checks succeeded.');

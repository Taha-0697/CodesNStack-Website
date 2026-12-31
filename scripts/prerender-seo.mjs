import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const templatePath = path.join(distDir, 'index.html');
const seoManagerPath = path.join(root, 'src', 'utils', 'seoManager.ts');

if (!fs.existsSync(templatePath)) {
  console.error('[prerender-seo] dist/index.html not found. Run vite build first.');
  process.exit(1);
}

const templateHtml = fs.readFileSync(templatePath, 'utf8');
const seoSource = fs.readFileSync(seoManagerPath, 'utf8');

function escapeAttr(raw) {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Parse each route object cleanly (never cross brace boundaries)
const blockRegex = /\{([^{}]*canonicalPath:\s*'[^']+'[^{}]*)\}/g;

const seenPaths = new Set();
let count = 0;
let match;

while ((match = blockRegex.exec(seoSource)) !== null) {
  const block = match[1];
  const title = block.match(/title:\s*'([^']+)'/)?.[1];
  const description = block.match(/description:\s*'([^']+)'/)?.[1];
  const keywords = block.match(/keywords:\s*'([^']+)'/)?.[1];
  const canonicalPath = block.match(/canonicalPath:\s*'([^']+)'/)?.[1];
  const robots = block.match(/robots:\s*'([^']+)'/)?.[1];
  if (!title || !description || !canonicalPath || canonicalPath === '/' || seenPaths.has(canonicalPath)) continue;
  seenPaths.add(canonicalPath);

  const canonicalUrl = `https://codesnstack.com${canonicalPath}`;
  const robotsValue = robots || 'index, follow';

  let html = templateHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeAttr(title)}</title>`)
    .replace(
      /<meta\s+name="title"\s+content="[^"]*"\s*\/?>/,
      `<meta name="title" content="${escapeAttr(title)}" />`
    )
    .replace(
      /<meta\s+name="description"[\s\S]*?content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeAttr(description)}" />`
    )
    .replace(
      /<meta\s+name="keywords"[\s\S]*?content="[^"]*"\s*\/?>/,
      `<meta name="keywords" content="${escapeAttr(keywords)}" />`
    )
    .replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/,
      `<meta name="robots" content="${escapeAttr(robotsValue)}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${escapeAttr(canonicalUrl)}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:url" content="${escapeAttr(canonicalUrl)}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escapeAttr(title)}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escapeAttr(description)}" />`
    );

  const cleanRel = canonicalPath.replace(/^\/+/, '');
  const outDir = path.join(distDir, cleanRel);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
  count++;
}

console.log(`[prerender-seo] Generated ${count} route-specific HTML files with exact canonical tags.`);

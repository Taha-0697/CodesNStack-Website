import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { callExpertAi } from '../lib/ai-router.mjs';
import { withCodesNStackAiPersona } from '../lib/ai-marketing-persona.mjs';

const BLOG_TOPICS = [
  { slug: 'custom-erp-odoo', name: 'Custom ERP & Odoo', match: /erp|odoo|spreadsheet|inventory|accounting/i },
  { slug: 'ai-agents-automation', name: 'AI Agents & Automation', match: /ai|chatbot|rag|n8n|automation|whatsapp/i },
  { slug: 'web-mobile-apps', name: 'Web & Mobile Apps', match: /web|mobile|dashboard|mvp|stack|vitals/i },
  { slug: 'cloud-devops', name: 'Cloud & DevOps', match: /cloud|devops|database|index|backup|legacy|zero-downtime/i },
  { slug: 'ecommerce-growth', name: 'E-Commerce & Growth', match: /shopify|woocommerce|ecommerce|store|conversion/i },
  { slug: 'seo-security-qa', name: 'SEO, Security & QA', match: /seo|owasp|security|playwright|test/i },
];

function classifyTopic(text) {
  const hit = BLOG_TOPICS.find((t) => t.match.test(String(text || '')));
  return hit || BLOG_TOPICS[0];
}

const root = process.cwd();
const blogDir = path.join(root, 'public', 'blog');
const articlesDir = path.join(blogDir, 'articles');
const statusPath = path.join(root, 'docs', 'seo-blog-publish-status.json');
const sitemapPath = path.join(root, 'public', 'sitemap.xml');
const reportPath = path.join(root, 'docs', 'search-console-report.json');
const siteOrigin = 'https://codesnstack.com';
const serviceLinks = [
  { label: 'Custom ERP development', path: '/services/custom-web-erp' },
  { label: 'Odoo implementation', path: '/services/odoo-enterprise' },
  { label: 'Custom web applications', path: '/services/custom-web-apps' },
  { label: 'AI integrations', path: '/services/ai-integrations' },
  { label: 'Cloud and DevOps', path: '/services/cloud-devops' },
  { label: 'ERP modernization', path: '/services/erp-modernization' },
  { label: 'Mobile applications', path: '/services/mobile-apps' },
  { label: 'Shopify & WordPress e-commerce', path: '/services/shopify-wordpress-ecommerce' },
  { label: 'UI/UX design systems', path: '/services/ui-ux-design' },
  { label: 'Technical SEO & Core Web Vitals', path: '/services/seo-performance' },
  { label: 'Playwright QA & OWASP security', path: '/services/qa-security-audits' },
  { label: 'Enterprise case studies', path: '/case-studies' },
];

function saveStatus(status) {
  fs.mkdirSync(path.dirname(statusPath), { recursive: true });
  fs.writeFileSync(statusPath, JSON.stringify(status, null, 2), 'utf8');
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugify(value) {
  return String(value || '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 72);
}

function readArticleIndex() {
  const indexPath = path.join(blogDir, 'index.json');
  if (!fs.existsSync(indexPath)) return [];
  const parsed = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  if (!Array.isArray(parsed)) throw new Error('public/blog/index.json must contain an article array.');
  return parsed;
}

function chooseOpportunity(report, existing) {
  if (report?.status !== 'configured' || !Array.isArray(report.queries)) return null;
  const used = new Set(existing.map((article) => String(article.targetQuery || '').toLowerCase()));
  return report.queries
    .filter((row) =>
      typeof row.query === 'string' &&
      row.query.trim().length >= 5 &&
      Number(row.impressions) >= 25 &&
      !/codesnstack/i.test(row.query) &&
      !used.has(row.query.trim().toLowerCase())
    )
    .sort((a, b) => Number(b.impressions) - Number(a.impressions))[0] || null;
}

function parseArticle(text) {
  const cleaned = String(text || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const article = JSON.parse(cleaned);
  if (
    typeof article.title !== 'string' ||
    typeof article.description !== 'string' ||
    typeof article.introduction !== 'string' ||
    typeof article.conclusion !== 'string' ||
    !Array.isArray(article.sections) ||
    !Array.isArray(article.keywords) ||
    !Array.isArray(article.links)
  ) {
    throw new Error('AI response does not match the SEO article schema.');
  }
  if (article.title.length < 30 || article.title.length > 75) throw new Error('AI article title must be 30–75 characters.');
  if (article.description.length < 80 || article.description.length > 180) throw new Error('AI article description must be 80–180 characters.');
  if (article.sections.length < 3 || article.sections.length > 7) throw new Error('AI article must contain 3–7 sections.');
  const paragraphs = article.sections.flatMap((section) => section.paragraphs || []);
  const wordCount = [
    article.introduction,
    ...paragraphs,
    article.conclusion,
  ].join(' ').split(/\s+/).filter(Boolean).length;
  if (paragraphs.length < 6 || wordCount < 400) throw new Error('AI article is too short to publish; at least 400 words and six section paragraphs are required.');
  if (article.sections.some((section) =>
    typeof section.heading !== 'string' ||
    !Array.isArray(section.paragraphs) ||
    section.paragraphs.some((paragraph) => typeof paragraph !== 'string' || paragraph.trim().length < 50)
  )) {
    throw new Error('AI article section content is incomplete.');
  }
  const allowedPaths = new Set(serviceLinks.map((link) => link.path));
  article.links = article.links.filter((link) =>
    link && typeof link.label === 'string' && allowedPaths.has(link.path)
  );
  article.keywords = article.keywords
    .filter((keyword) => typeof keyword === 'string' && keyword.trim())
    .slice(0, 8);
  return article;
}

function renderArticlePage(article) {
  const canonical = `${siteOrigin}/blog/${article.slug}/`;
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.title,
    description: article.description,
    datePublished: article.publishedAt,
    dateModified: article.publishedAt,
    author: { '@type': 'Organization', name: 'CodesNStack' },
    publisher: { '@type': 'Organization', name: 'CodesNStack', url: siteOrigin },
    mainEntityOfPage: canonical,
  }).replace(/</g, '\\u003c');
  const sections = article.sections.map((section) => `
    <section>
      <h2>${escapeHtml(section.heading)}</h2>
      ${(section.paragraphs || []).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('\n')}
    </section>
  `).join('\n');
  const links = article.links.length
    ? `<aside><h2>Related services</h2><ul>${article.links.map((link) => `<li><a href="${escapeHtml(link.path)}">${escapeHtml(link.label)}</a></li>`).join('')}</ul></aside>`
    : '';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(article.title)} | CodesNStack Insights</title>
  <meta name="description" content="${escapeHtml(article.description)}">
  <meta name="keywords" content="${escapeHtml(article.keywords.join(', '))}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${escapeHtml(article.title)}">
  <meta property="og:description" content="${escapeHtml(article.description)}">
  <meta property="og:url" content="${canonical}">
  <script type="application/ld+json">${jsonLd}</script>
  <style>
    :root{font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:#172033;background:#f8fafc}
    body{margin:0;line-height:1.75}a{color:#4338ca}header,main,footer{max-width:760px;margin:auto;padding:1.25rem}
    header{padding-top:2rem}main{background:#fff;border:1px solid #e2e8f0;border-radius:1rem;margin-top:1rem;margin-bottom:2rem;padding:clamp(1.25rem,5vw,3rem)}
    h1{font-size:clamp(2rem,5vw,3rem);line-height:1.15;letter-spacing:-.03em}h2{font-size:1.4rem;margin-top:2rem}
    .muted{color:#526079;font-size:.95rem}.intro{font-size:1.15rem;color:#334155}
    .cta{display:inline-block;background:#4338ca;color:#fff;text-decoration:none;padding:.75rem 1rem;border-radius:.65rem;font-weight:700}
    @media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}
  </style>
</head>
<body>
  <header><a href="/">CodesNStack</a> · <a href="/blog/">Insights</a></header>
  <main>
    <p class="muted"><time datetime="${escapeHtml(article.publishedAt)}">${escapeHtml(article.publishedAt.slice(0, 10))}</time> · ${article.wordCount} words</p>
    <article>
      <h1>${escapeHtml(article.title)}</h1>
      <p class="intro">${escapeHtml(article.introduction)}</p>
      ${sections}
      <section><h2>Conclusion</h2><p>${escapeHtml(article.conclusion)}</p></section>
      ${links}
      <p><a class="cta" href="/#contact">Discuss a software project</a></p>
    </article>
  </main>
  <footer><a href="/blog/">More CodesNStack insights</a></footer>
</body>
</html>`;
}

function renderBlogIndex(articles) {
  const topicCards = BLOG_TOPICS.map((t) => {
    const count = articles.filter((a) => (a.topicSlug || classifyTopic(a.title + ' ' + a.targetQuery).slug) === t.slug).length;
    return `<a class="topic-card" href="/blog/topics/${t.slug}/"><strong>${escapeHtml(t.name)}</strong><span>${count} article${count === 1 ? '' : 's'}</span></a>`;
  }).join('\n');
  const entries = articles.map((article) => `
    <article>
      <p class="muted">${escapeHtml(String(article.publishedAt || '').slice(0, 10))} · ${escapeHtml(article.topic || classifyTopic(article.title + ' ' + article.targetQuery).name)}</p>
      <h2><a href="/blog/${encodeURIComponent(article.slug)}/">${escapeHtml(article.title)}</a></h2>
      <p>${escapeHtml(article.description)}</p>
    </article>
  `).join('\n');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tech & Software Engineering Blogs | CodesNStack</title>
<meta name="description" content="Practical AI-researched blogs on custom software, ERP, web and mobile applications, AI integration, cloud operations, and business growth.">
<meta name="robots" content="index, follow"><link rel="canonical" href="${siteOrigin}/blog/">
<style>:root{font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:#172033;background:#f8fafc}body{margin:0;line-height:1.7}header,main,footer{max-width:920px;margin:auto;padding:1.25rem}header{padding-top:2rem}main{background:#fff;border:1px solid #e2e8f0;border-radius:1rem;margin:1rem auto 2rem;padding:clamp(1.25rem,5vw,3rem)}.topics{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1rem;margin:1.5rem 0 2rem}.topic-card{display:flex;flex-direction:column;gap:.25rem;padding:1rem 1.15rem;border:1px solid #e2e8f0;border-radius:.85rem;text-decoration:none;background:#f8fafc;color:#0f172a}.topic-card span{font-size:.85rem;color:#64748b}article{padding:1rem 0;border-bottom:1px solid #e2e8f0}h1{font-size:2.4rem;line-height:1.15}a{color:#4338ca}.muted{color:#526079;font-size:.9rem}</style></head>
<body><header><a href="/">CodesNStack</a></header><main><h1>Tech &amp; Software Engineering Blogs</h1>
<p>Practical guidance on software engineering, AI automation, ERP modernization, and scaling modern businesses.</p>
<div class="topics">${topicCards}</div>
${entries || '<p>New articles are published every 8 hours.</p>'}
</main><footer><a href="/#contact">Talk to CodesNStack</a></footer></body></html>`;
}

function renderTopicPage(topic, articles) {
  const entries = articles.map((article) => `
    <article>
      <p class="muted">${escapeHtml(String(article.publishedAt || '').slice(0, 10))}</p>
      <h2><a href="/blog/${encodeURIComponent(article.slug)}/">${escapeHtml(article.title)}</a></h2>
      <p>${escapeHtml(article.description)}</p>
    </article>
  `).join('\n');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(topic.name)} Blogs | CodesNStack</title>
<meta name="description" content="Guides and technical SEO articles about ${escapeHtml(topic.name)} from CodesNStack.">
<meta name="robots" content="index, follow"><link rel="canonical" href="${siteOrigin}/blog/topics/${topic.slug}/">
<style>:root{font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:#172033;background:#f8fafc}body{margin:0;line-height:1.7}header,main,footer{max-width:860px;margin:auto;padding:1.25rem}header{padding-top:2rem}main{background:#fff;border:1px solid #e2e8f0;border-radius:1rem;margin:1rem auto 2rem;padding:clamp(1.25rem,5vw,3rem)}article{padding:1rem 0;border-bottom:1px solid #e2e8f0}h1{font-size:2.2rem;line-height:1.15}a{color:#4338ca}.muted{color:#526079;font-size:.9rem}</style></head>
<body><header><a href="/">CodesNStack</a> · <a href="/blog/">All Blog Topics</a></header><main><h1>${escapeHtml(topic.name)}</h1>
${entries || '<p>New articles for this topic are generated every 8 hours.</p>'}
</main><footer><a href="/#contact">Talk to CodesNStack</a></footer></body></html>`;
}

function addSitemapEntry(xml, url, lastmod) {
  if (xml.includes(`<loc>${url}</loc>`)) {
    if (!url.endsWith('/blog/')) return xml;
    const entryPattern = new RegExp(`(<url>\\s*<loc>${url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</loc>[\\s\\S]*?<lastmod>)[^<]*(</lastmod>[\\s\\S]*?</url>)`);
    return xml.replace(entryPattern, `$1${lastmod}$2`);
  }
  const entry = `  <url>\n    <loc>${url}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>\n`;
  return xml.replace('</urlset>', `${entry}</urlset>`);
}

const CURATED_TECH_BLOG_TOPICS = [
  'How Growing Businesses Outgrow Spreadsheets and Transition to Custom ERP Systems',
  'Odoo ERP Customization vs Off-the-Shelf SaaS for Multi-Branch Inventory and Accounting',
  'Using AI Chatbots and RAG Knowledge Bases to Qualify B2B Leads 24/7',
  'n8n Workflow Automation: Connecting CRM, WhatsApp Business, and Invoicing Without Manual Entry',
  'High-Performance Web Applications: Why Core Web Vitals Directly Impact B2B Conversions',
  'Mobile App Architecture for Growing Brands: Native vs Cross-Platform Trade-Offs',
  'Zero-Downtime Legacy ERP Modernization: Moving Monoliths to Cloud-Native APIs',
  'Shopify and WooCommerce ERP Integration: Eliminating Stock Mismatches at Scale',
  'Technical SEO Architecture for Service Companies: Canonicals, Schema, and Indexing Health',
  'Application Security Hardening: Practical OWASP Top 10 Defenses for Business Portals',
  'Automated Playwright End-to-End Testing to Stop Revenue-Breaking Releases',
  'Cloud DevOps and Server Reliability: CI/CD Pipelines, Backups, and Zero-Downtime Deploys',
  'Designing Bilingual LTR and RTL Enterprise Dashboards Users Actually Enjoy',
  'Database Performance Tuning and Indexing Strategies for High-Growth SaaS Platforms',
  'Choosing the Right Tech Stack for a Production MVP Without Over-Engineering',
];

const TARGET_BLOGS_PER_RUN = Math.max(1, Math.min(5, Number(process.env.BLOGS_PER_RUN || 5)));
const now = new Date();
const today = now.toISOString().slice(0, 10);
const report = fs.existsSync(reportPath) ? JSON.parse(fs.readFileSync(reportPath, 'utf8')) : { status: 'not_configured', queries: [] };
let existing = readArticleIndex();
const usedTopics = new Set(existing.map((a) => String(a.targetQuery || '').toLowerCase()));

// Collect up to 5 distinct topics: Search Console opportunities first, then curated tech/business topics
const topicQueue = [];
if (report?.status === 'configured' && Array.isArray(report.queries)) {
  const gscCandidates = report.queries
    .filter((row) => typeof row.query === 'string' && row.query.trim().length >= 5 && Number(row.impressions) >= 25 && !/codesnstack/i.test(row.query) && !usedTopics.has(row.query.trim().toLowerCase()))
    .sort((a, b) => Number(b.impressions) - Number(a.impressions));
  for (const row of gscCandidates) {
    if (topicQueue.length >= TARGET_BLOGS_PER_RUN) break;
    topicQueue.push({ query: row.query.trim(), impressions: Number(row.impressions), clicks: Number(row.clicks || 0) });
    usedTopics.add(row.query.trim().toLowerCase());
  }
}
for (const topic of CURATED_TECH_BLOG_TOPICS) {
  if (topicQueue.length >= TARGET_BLOGS_PER_RUN) break;
  if (!usedTopics.has(topic.toLowerCase())) {
    topicQueue.push({ query: topic, impressions: 0, clicks: 0 });
    usedTopics.add(topic.toLowerCase());
  }
}

const publishedBatch = [];
let sitemap = fs.readFileSync(sitemapPath, 'utf8');
fs.mkdirSync(articlesDir, { recursive: true });

for (const opportunity of topicQueue) {
  const prompt = withCodesNStackAiPersona(`Create one original, publish-ready English blog article for CodesNStack.
Topic focus: ${opportunity.query}

Ground only in known software engineering capabilities: custom ERP and web application engineering, .NET Core, React, Next.js, Odoo customization, mobile applications, Shopify/WordPress, AI chatbots & RAG integrations, n8n workflow automation, cloud/DevOps, technical SEO, and QA. Explain practical trade-offs and actionable questions a business team can use. Do not invent client stories, certifications, prices, statistics, measured results, guarantees, legal advice, or provider capabilities. Avoid repetitive keyword stuffing and do not mention framework version numbers.

Return ONLY JSON with this exact shape:
{"title":"30-75 characters","description":"80-180 characters","introduction":"two or three sentences",
"keywords":["..."],"sections":[{"heading":"...","paragraphs":["...","..."]}],
"conclusion":"...","links":[{"label":"...","path":"/services/..."}]}
Write 4-6 sections with at least two substantial paragraphs each, 400-900 words overall.
Use only these internal service links when relevant: ${JSON.stringify(serviceLinks)}.
Do not include HTML, markdown, external citations, or facts not included in this brief.`, 'website-seo');

  try {
    const ai = await callExpertAi({ prompt, temperature: 0.35, maxTokens: 2200 });
    if (!ai.ok) {
      console.warn(`[seo-blog-publish] Skipped "${opportunity.query}": ${ai.reason || 'provider unavailable'}`);
      continue;
    }
    const generated = parseArticle(ai.text);
    const slugBase = slugify(generated.title) || `tech-blog-${today}`;
    const existingSlugs = new Set(existing.map((article) => article.slug));
    let slug = slugBase;
    if (existingSlugs.has(slug)) slug = `${slugBase}-${today}`;
    if (existingSlugs.has(slug)) slug = `${slugBase}-${Date.now()}`;
    const topic = classifyTopic(`${generated.title} ${opportunity.query}`);
    const article = {
      ...generated,
      slug,
      topic: topic.name,
      topicSlug: topic.slug,
      targetQuery: opportunity.query,
      publishedAt: new Date().toISOString(),
      provider: ai.provider,
    };
    article.wordCount = [
      article.introduction,
      ...article.sections.flatMap((section) => section.paragraphs),
      article.conclusion,
    ].join(' ').split(/\s+/).filter(Boolean).length;

    fs.writeFileSync(path.join(articlesDir, `${slug}.json`), JSON.stringify(article, null, 2), 'utf8');
    const pageDir = path.join(blogDir, slug);
    fs.mkdirSync(pageDir, { recursive: true });
    fs.writeFileSync(path.join(pageDir, 'index.html'), renderArticlePage(article), 'utf8');

    existing = [article, ...existing];
    sitemap = addSitemapEntry(sitemap, `${siteOrigin}/blog/`, today);
    sitemap = addSitemapEntry(sitemap, `${siteOrigin}/blog/${slug}/`, today);
    publishedBatch.push({ slug, title: article.title, targetQuery: article.targetQuery, provider: article.provider, wordCount: article.wordCount, url: `${siteOrigin}/blog/${slug}/` });
  } catch (err) {
    console.warn(`[seo-blog-publish] Article generation error for "${opportunity.query}":`, err?.message || err);
  }
}

if (publishedBatch.length > 0) {
  fs.writeFileSync(path.join(blogDir, 'index.json'), JSON.stringify(existing, null, 2), 'utf8');
  fs.writeFileSync(path.join(blogDir, 'index.html'), renderBlogIndex(existing), 'utf8');
  for (const topic of BLOG_TOPICS) {
    const topicArticles = existing.filter((a) => (a.topicSlug || classifyTopic(`${a.title} ${a.targetQuery}`).slug) === topic.slug);
    const topicDir = path.join(blogDir, 'topics', topic.slug);
    fs.mkdirSync(topicDir, { recursive: true });
    fs.writeFileSync(path.join(topicDir, 'index.html'), renderTopicPage(topic, topicArticles), 'utf8');
    sitemap = addSitemapEntry(sitemap, `${siteOrigin}/blog/topics/${topic.slug}/`, today);
  }
  fs.writeFileSync(sitemapPath, sitemap, 'utf8');
}

saveStatus({
  status: publishedBatch.length > 0 ? 'published' : 'skipped',
  targetPerRun: TARGET_BLOGS_PER_RUN,
  publishedCount: publishedBatch.length,
  articles: publishedBatch,
  checkedAt: now.toISOString(),
});
console.log(`[seo-blog-publish] Published ${publishedBatch.length}/${TARGET_BLOGS_PER_RUN} tech/business blog articles.`);

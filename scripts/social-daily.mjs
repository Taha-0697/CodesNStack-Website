import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { withCodesNStackAiPersona } from '../lib/ai-marketing-persona.mjs';
import { callExpertAi } from '../lib/ai-router.mjs';
import { directVideoStoryboard } from '../lib/ai-video-director.mjs';
import { generateStorySceneImages } from '../lib/story-scene-images.mjs';
import {
  createEmptyStoryState,
  getNextStoryContext,
  recordStoryEpisode,
} from '../lib/social-story-series.mjs';
import {
  renderBrandedSocialPng,
  renderBrandedSocialVideo,
  renderHtmlPdf,
  closeBrandMediaBrowser,
  escapeHtml,
} from '../lib/brand-media.mjs';

const root = process.cwd();
const docsDir = path.join(root, 'docs');
const socialMediaDir = path.join(root, 'social-media');
const mdPath = path.join(docsDir, 'social-daily-posts.md');
const jsonPath = path.join(docsDir, 'social-daily-posts.json');
const storySeriesPath = path.join(docsDir, 'social-story-series.json');

const now = new Date();
const today = now.toISOString().slice(0, 10);
const slot = now.getUTCHours() < 12 ? 'am' : 'pm';
const runTimestamp = now.toISOString().replace(/[-:.]/g, '');
const runId = (process.env.GITHUB_RUN_ID || `${process.pid}`).replace(/[^a-zA-Z0-9-]/g, '');
const runKey = `${runTimestamp}-${runId}`;

// Fixed boolean: only enable free mode when explicitly set to 'true'
const freeMode = String(process.env.SOCIAL_FREE_MODE || '').trim().toLowerCase() === 'true';
const shouldPublish =
  !freeMode &&
  (process.argv.includes('--publish') ||
    String(process.env.SOCIAL_AUTO_PUBLISH || '').trim().toLowerCase() === 'true');

const CONTENT_PILLARS = [
  'Why Growing Companies Outgrow Spreadsheets — When to Move to a Custom ERP vs. Odoo',
  'How Odoo ERP Unifies Inventory, POS, Invoicing & HR Without Per-Seat SaaS Bloat',
  'Building High-Retention Mobile Apps (Flutter, Kotlin & Swift) That Turn First-Time Users into Repeat Buyers',
  'Turning Website Traffic into Qualified Leads 24/7 with RAG-Powered AI Chatbots & WhatsApp Agents',
  'Eliminating 10+ Hours of Weekly Copy-Paste Work Using n8n, CRM, Email & WhatsApp Automation',
  'Why Slow Websites Lose Ready-to-Buy Customers — Next.js & Core Web Vitals Architecture',
  'Modernizing Legacy Desktop & Monolith Software into Scalable .NET Core APIs & Cloud Web Portals',
  'Custom Client Portals, LMS & Multi-Vendor Marketplaces Built with Laravel & React',
  'Fixing Slow, Vulnerable WordPress & WooCommerce Stores Before Peak Sales Traffic Hits',
  'Shopify Checkout Friction & ERP Inventory Sync — Turning Storefront Visits into Paid Orders',
  'Zero-Downtime Cloud Migrations, CI/CD Pipelines & Managed DevOps for Growing SaaS Teams',
  'UI/UX Redesigns That Reduce Onboarding Drop-Off — From Figma Prototypes to Design Systems',
  'Database Performance Tuning (PostgreSQL & MSSQL) — Fixing Slow Queries Before Scaling Infrastructure',
  'Technical SEO, Schema Markup & Google Indexing Strategy That Brings High-Intent B2B Leads',
  'OWASP Security Hardening, RBAC & Automated Backups — Protecting Customer Data & Reputation',
  'Launching a Production-Ready MVP in Weeks — Dedicated Engineering Teams & Fractional CTO Guidance',
  'Unifying Disconnected Tools via API Integrations (Stripe, WhatsApp Cloud API, Meta, HubSpot & ERPs)',
  'Catching Revenue-Breaking Bugs Before Customers Do with Automated Unit & Playwright E2E Testing',
];

const FULL_SERVICES_CATALOG = [
  'SaaS Platforms & Multi-Tenant Web Apps',
  'Custom ERPs & Low-Code Odoo ERP Customization',
  'Websites & Web Apps (React.js, Next.js, JavaScript, .NET Core / MVC, PHP, Laravel)',
  'Mobile Apps (Android Kotlin, iOS Swift, Flutter)',
  'E-Commerce & CMS (Shopify, WordPress, WooCommerce)',
  'AI Chatbots, LLM Integrations, RAG & n8n Workflow Automation',
  'UI/UX Design, Figma Prototypes & Dashboard Redesigns',
  'Cloud, DevOps, CI/CD & Managed Server Administration',
  'API & Payment Integrations (Stripe, WhatsApp Cloud API, Meta, CRMs)',
  'Database Engineering, Migrations & Query Optimization',
  'Technical SEO, Core Web Vitals & Analytics Tracking',
  'Security Hardening, OWASP Reviews & Automated Playwright QA',
  'MVP Builds, Dedicated Freelance Engineers & Technical Consulting',
];

async function fetchWithTimeout(url, init = {}, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function loadRecentThemes(limit = 24) {
  const seen = new Set();
  try {
    if (fs.existsSync(jsonPath)) {
      const prev = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      if (prev?.theme) seen.add(String(prev.theme).trim());
    }
    const liDir = path.join(socialMediaDir, 'linkedin');
    if (fs.existsSync(liDir)) {
      const dirs = fs
        .readdirSync(liDir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort()
        .reverse()
        .slice(0, limit);
      for (const dir of dirs) {
        const fullDir = path.join(liDir, dir);
        for (const file of fs.readdirSync(fullDir)) {
          if (file.endsWith('.json')) {
            const data = JSON.parse(fs.readFileSync(path.join(fullDir, file), 'utf8'));
            if (data?.theme) seen.add(String(data.theme).trim());
          }
        }
      }
    }
  } catch {
    // Ignore unreadable history
  }
  return Array.from(seen).filter(Boolean).slice(0, limit);
}

const recentThemes = loadRecentThemes();
const recentLower = recentThemes.map((t) => t.toLowerCase());
const runSeed = Number(String(process.env.GITHUB_RUN_NUMBER || process.env.GITHUB_RUN_ID || now.getTime()).slice(-6)) || 0;
const unusedPillars = CONTENT_PILLARS.filter((p) => {
  const short = p.toLowerCase().slice(0, 28);
  return !recentLower.some((r) => r.includes(short) || short.includes(r.slice(0, 28)));
});
const candidatePool = unusedPillars.length > 0 ? unusedPillars : CONTENT_PILLARS;
const pillarIndex = Math.abs(runSeed + now.getUTCDate() + now.getUTCHours()) % candidatePool.length;
const targetPillar = candidatePool[pillarIndex];

const avoidBlock = recentThemes.length
  ? `\nSTRICT ANTI-REPETITION RULE — DO NOT repeat or closely paraphrase any of these recent themes:\n- ${recentThemes.join('\n- ')}\n`
  : '';

const SOCIAL_PROMPT = withCodesNStackAiPersona(
  `Create today's (${today} · ${slot.toUpperCase()} UTC) social media campaign for CodesNStack (https://codesnstack.com).
Brand Identity: Logo https://codesnstack.com/logo.svg | Tagline: "SOFTWARE SERVICES" | Colors: Obsidian Navy #060913, Indigo #4F46E5, Cyan #06B6D4, Emerald #10B981.
Full Services & Freelancing Capabilities:
- ${FULL_SERVICES_CATALOG.join('\n- ')}
Markets: USA, UK, Germany, UAE, Oman, and Pakistan.

REQUIRED CONTENT PILLAR: ${targetPillar}
ANGLE INSTRUCTION: Rotate between a concrete customer use case ("How a business uses this"), a technical myth-buster, a 3-step implementation blueprint, or a before-vs-after operational breakdown. Make it genuinely useful to IT decision-makers and founders—show *how* they can put CodesNStack services to work immediately.
${avoidBlock}
Return STRICT JSON (no markdown fences) with this exact shape:
{
  "theme": "Unique punchy campaign theme (max 10 words)",
  "keyDataPoints": ["3 short grounded engineering specs/timelines/KPIs — NO fabricated client claims"],
  "visualBrief": "Concise 1-sentence art direction for a dark-mode 3D isometric graphic (NO text/letters/words in image)",
  "graphic": {
    "pitchTag": "Short punchy 3-5 word uppercase marketing hook",
    "highlightMetric": "Short stat/spec for floating card (e.g. 4-8 WKS, <2.5s LCP, 99.9% CI)",
    "highlightLabel": "2-4 word label under the stat",
    "ctaByPlatform": {
      "linkedin": "Short 2-4 word B2B CTA",
      "instagram": "Short 2-4 word IG CTA",
      "facebook": "Short 2-4 word FB CTA"
    },
    "badgeByPlatform": {
      "linkedin": "Short platform+topic badge (max 4 words)",
      "instagram": "Short platform+topic badge (max 4 words)",
      "facebook": "Short platform+topic badge (max 4 words)"
    }
  },
  "linkedin": "Executive B2B LinkedIn post (140-210 words) with strong hook, 3 crisp bullet takeaways, consultation CTA, and 3-5 hashtags",
  "instagram": "Punchy visual Instagram caption (70-120 words) with scannable lines, consultation CTA (link in bio), and 6-8 hashtags",
  "facebook": "Conversational, conversion-focused Facebook post (90-150 words) inviting businesses to book a free consultation and 3-5 hashtags"
}
Do NOT include raw phone numbers or WhatsApp links in the copy; point readers to https://codesnstack.com.`,
  'social-posts'
);

function tryParseJson(raw) {
  try {
    const cleaned = String(raw || '')
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : cleaned);
    if (parsed?.linkedin && parsed?.instagram && parsed?.facebook) return parsed;
    return null;
  } catch {
    return null;
  }
}

async function fetchWebsiteContext() {
  try {
    const res = await fetchWithTimeout('https://codesnstack.com', { method: 'GET' }, 10000);
    if (!res.ok) return '';
    const html = await res.text();
    const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim() || '';
    const desc =
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)?.[1]?.trim() || '';
    const keywords =
      html.match(/<meta[^>]+name=["']keywords["'][^>]+content=["']([^"']+)["']/i)?.[1]?.trim() || '';
    return `Live Website Title: ${title}\nMeta Description: ${desc}\nKeywords: ${keywords.slice(0, 320)}`;
  } catch {
    return '';
  }
}

async function fetchWorldTechTrends() {
  try {
    const res = await fetchWithTimeout(
      'https://hn.algolia.com/api/v1/search?query=AI%20automation%20OR%20LLM%20OR%20ERP%20OR%20cloud%20software&tags=story&hitsPerPage=6',
      { method: 'GET' },
      8000
    );
    if (!res.ok) return [];
    const json = await res.json();
    return (Array.isArray(json?.hits) ? json.hits : [])
      .map((h) => String(h?.title || '').trim())
      .filter(Boolean)
      .slice(0, 6);
  } catch {
    return [];
  }
}

let lastAiAttempts = [];

async function generateDailyPosts() {
  if (!freeMode) {
    const [siteContext, worldTrends] = await Promise.all([
      fetchWebsiteContext(),
      fetchWorldTechTrends(),
    ]);
    const liveContextBlock = [
      siteContext ? `\nLIVE WEBSITE SNAPSHOT (codesnstack.com):\n${siteContext}` : '',
      worldTrends.length
        ? `\nCURRENT WORLD TECH & AI SIGNALS (for fresh context — do NOT invent fake stats):\n- ${worldTrends.join('\n- ')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const enrichedPrompt = `${SOCIAL_PROMPT}${liveContextBlock}`;
    const routed = await callExpertAi({
      prompt: enrichedPrompt,
      temperature: 0.78,
      maxTokens: 1400,
      parseJson: tryParseJson,
    });
    lastAiAttempts = routed.attempts || [];

    if (routed.ok && routed.parsed) {
      return {
        provider: routed.provider,
        pillar: targetPillar,
        aiAttempts: lastAiAttempts,
        ...routed.parsed,
      };
    }
    console.warn(
      `[social-daily] All AI providers exhausted (${lastAiAttempts.length} attempts): ${JSON.stringify(lastAiAttempts.slice(0, 8))}`
    );
  }

  const shortTopic = targetPillar.split('(')[0].trim();
  const hooks = [
    `Still running a growing company on a 47-tab spreadsheet named "FINAL_v9_REAL"? Let's talk about ${shortTopic}.`,
    `Fun fact: customers don't wait 6 hours for a manual reply anymore. Here is how ${shortTopic} fixes that.`,
    `Your competitors aren't working harder—they just automated ${shortTopic} while you were copy-pasting invoices.`,
  ];
  const hook = hooks[pillarIndex % hooks.length];
  const keyDataPoints = [
    'Typical MVP scope: 4–8 weeks with weekly shippable demos',
    'Core Web Vitals target: LCP < 2.5s for stronger search & conversion',
    'Automation focus: connecting ERPs, CRMs & AI to cut repetitive admin work',
  ];
  return {
    provider: freeMode ? 'free-mode-rotated' : 'template-rotated',
    pillar: targetPillar,
    keyDataPoints,
    visualBrief:
      'Vibrant dark-mode 3D isometric workspace with AI robot assistant, developer avatars, code terminal, and glowing Indigo/Cyan/Emerald layers.',
    theme: shortTopic,
    linkedin: `${hook}\n\nWhat breaks first when a business scales on duct-taped tools:\n• Manual handoffs that lose warm leads after hours\n• Slow portals & disconnected inventory/billing\n• Zero visibility until something breaks\n\nCodesNStack builds Custom ERPs, Odoo, SaaS Dashboards, Web & Mobile Apps, Shopify, WordPress, AI Chatbots, and n8n Workflow Automation that actually talk to each other.\n\nReady to retire the spreadsheet chaos? Book an architecture audit at https://codesnstack.com`,
    instagram: `POV: Your team is still copy-pasting orders between WhatsApp and Excel at 11 PM.\n\nTime for an upgrade: ${shortTopic}\n• 24/7 AI chatbots + RAG answers\n• Custom ERPs, Odoo, Shopify & Mobile Apps\n• Automated CRM & WhatsApp workflows\n\nTap the link in bio or visit codesnstack.com to automate the boring stuff.`,
    facebook: `Be honest—how many hours did your team lose this week to manual follow-ups and slow software?\n\nWith ${shortTopic}, CodesNStack turns messy office workflows into fast, automated systems:\n• Custom ERPs, Odoo & SaaS Dashboards\n• AI Chatbots that reply & qualify leads 24/7\n• High-speed Web, Mobile, Shopify & WordPress builds\n\nMessage us or visit https://codesnstack.com for a free consultation!`,
  };
}

const PROMPT_LINK_FIX = (text) =>
  String(text || '').replace(/\[link\]|\[website\]|\[url\]/gi, 'https://codesnstack.com');

async function generatePlatformImage(platform, theme, outPath, fallbackPath) {
  // Create original graphics locally; image generation never invokes a paid model API.
  try {
    const g = currentGraphic || {};
    const rendered = await renderBrandedSocialPng({
      platform,
      theme: theme || targetPillar.split('(')[0].trim(),
      pillar: targetPillar,
      pitchTag: g.pitchTag,
      ctaLabel: g.ctaByPlatform?.[platform],
      highlightMetric: g.highlightMetric,
      highlightLabel: g.highlightLabel,
      badgeLabel: g.badgeByPlatform?.[platform],
      keyDataPoints: currentKeyDataPoints,
      date: today,
      outPath,
    });
    if (rendered) return rendered;
  } catch (err) {
    console.warn(`[social-daily] Branded PNG render skipped for ${platform}:`, err?.message || err);
  }

  // Last-resort static branded file copy
  if (fs.existsSync(fallbackPath)) {
    const fallbackOut = outPath.replace(/\.png$/i, path.extname(fallbackPath) || '.jpg');
    fs.copyFileSync(fallbackPath, fallbackOut);
    return {
      generated: false,
      file: path.basename(fallbackOut),
      source: freeMode ? 'free-mode-branded' : 'branded-fallback',
    };
  }
  return { generated: false, file: null, source: 'none' };
}

const SOCIAL_HASHTAGS = [
  '#CodesNStack',
  '#SoftwareDevelopment',
  '#AIAutomation',
  '#LLMIntegration',
  '#AIAgents',
  '#BusinessAutomation',
  '#DigitalTransformation',
  '#CustomERP',
  '#OdooERP',
  '#WebDevelopment',
  '#MobileAppDevelopment',
  '#FlutterDev',
  '#NextJS',
  '#ReactJS',
  '#DotNetCore',
  '#CloudDevOps',
  '#TechnicalSEO',
  '#ShopifyDevelopment',
  '#WordPressDevelopment',
  '#UIUXDesign',
  '#n8nAutomation',
  '#WhatsAppAPI',
  '#TechConsulting',
  '#SaaSDevelopment',
  '#EnterpriseSoftware',
  '#CyberSecurity',
  '#OmanTech',
  '#UAETech',
];

function formatPostWithLinksAndHashtags(raw) {
  const body = cleanSocialCopy(raw)
    .replace(/(\s*#[A-Za-z0-9_]+){3,}\s*$/m, '')
    .trim();
  const connectBlock = [
    '━━━━━━━━━━━━━━━',
    '🤝 Follow & Connect with @CodesNStack:',
    '🌐 Website: https://codesnstack.com',
    '💼 LinkedIn: https://www.linkedin.com/company/codesnstack/',
    '📸 Instagram: https://www.instagram.com/codesnstack.ai/',
    '📘 Facebook: https://www.facebook.com/CodesNStack/',
    '💬 WhatsApp: https://wa.me/96874198879 (+968 7419 8879)',
    '✉️ Email: contact@codesnstack.com',
    '',
    SOCIAL_HASHTAGS.join(' '),
  ].join('\n');
  return `${body}\n\n${connectBlock}`;
}

function cleanSocialCopy(raw) {
  return String(raw || '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function buildPublicGithubImageUrl(platform, date, fileName) {
  const repo = (process.env.GITHUB_REPOSITORY || 'Taha-0697/CodesNStack-Website').trim();
  const branch = (process.env.GITHUB_REF_NAME || 'main').trim();
  if (!fileName) return '';
  return `https://raw.githubusercontent.com/${repo}/${branch}/social-media/${platform}/${date}/${fileName}`;
}

function buildPublicGithubAssetUrl(fileName) {
  const repo = (process.env.GITHUB_REPOSITORY || 'Taha-0697/CodesNStack-Website').trim();
  const branch = (process.env.GITHUB_REF_NAME || 'main').trim();
  const encodedPath = String(fileName || '').split('/').map(encodeURIComponent).join('/');
  return encodedPath ? `https://raw.githubusercontent.com/${repo}/${branch}/${encodedPath}` : '';
}

async function publishToFacebook(message, imagePath = '') {
  const pageId = (process.env.FACEBOOK_PAGE_ID || '').trim();
  const token = (
    process.env.FACEBOOK_PAGE_ACCESS_TOKEN ||
    process.env.META_SYSTEM_USER_TOKEN ||
    ''
  ).trim();
  const version = (process.env.META_GRAPH_VERSION || 'v27.0').trim();
  if (!pageId || !token) return { status: 'skipped', reason: 'Missing FACEBOOK_PAGE_ID or token' };

  try {
    // Upload actual generated image as a native Facebook Photo post with caption
    if (imagePath && fs.existsSync(imagePath)) {
      const form = new FormData();
      const buf = fs.readFileSync(imagePath);
      const ext = path.extname(imagePath).toLowerCase() === '.jpg' ? 'image/jpeg' : 'image/png';
      form.append('source', new Blob([buf], { type: ext }), path.basename(imagePath));
      form.append('caption', message);
      form.append('access_token', token);
      const photoRes = await fetchWithTimeout(
        `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(pageId)}/photos`,
        { method: 'POST', body: form },
        30000
      );
      const photoJson = await photoRes.json().catch(() => ({}));
      if (photoRes.ok && (photoJson.post_id || photoJson.id)) {
        return { status: 'published', id: photoJson.post_id || photoJson.id, type: 'photo' };
      }
      console.warn(
        `[social-daily] Facebook photo upload failed (${photoRes.status}): ${photoJson?.error?.message || 'unknown'} — falling back to text feed`
      );
    }

    const res = await fetchWithTimeout(
      `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(pageId)}/feed`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, access_token: token }),
      }
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { status: 'failed', reason: json?.error?.message || `HTTP ${res.status}` };
    return { status: 'published', id: json.id, type: 'text' };
  } catch (err) {
    return { status: 'failed', reason: err?.message || 'Network error' };
  }
}

async function publishToInstagram(caption, publicImageUrl = '') {
  const pageId = (process.env.FACEBOOK_PAGE_ID || '').trim();
  let igId = (process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID || '').trim();
  const token = (
    process.env.INSTAGRAM_ACCESS_TOKEN ||
    process.env.FACEBOOK_PAGE_ACCESS_TOKEN ||
    process.env.META_SYSTEM_USER_TOKEN ||
    ''
  ).trim();
  const imageUrl = String(publicImageUrl || process.env.SOCIAL_DEFAULT_IMAGE_URL || '').trim();
  const version = (process.env.META_GRAPH_VERSION || 'v27.0').trim();

  if (!token) return { status: 'skipped', reason: 'Missing Instagram/Meta access token' };
  if (!imageUrl) {
    return { status: 'skipped', reason: 'No public image URL available for Instagram post' };
  }

  try {
    if (!igId && pageId) {
      const lookup = await fetchWithTimeout(
        `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(pageId)}?fields=instagram_business_account&access_token=${encodeURIComponent(token)}`
      );
      if (lookup.ok) {
        const lj = await lookup.json();
        igId = String(lj?.instagram_business_account?.id || '').trim();
      }
    }
    if (!igId) return { status: 'skipped', reason: 'Could not resolve INSTAGRAM_BUSINESS_ACCOUNT_ID' };

    const createRes = await fetchWithTimeout(
      `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(igId)}/media`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image_url: imageUrl, caption, access_token: token }),
      }
    );
    const created = await createRes.json().catch(() => ({}));
    if (!createRes.ok || !created.id) {
      return { status: 'failed', reason: created?.error?.message || `HTTP ${createRes.status}` };
    }

    // Poll Instagram media container until Meta finishes downloading & processing image_url
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const statusRes = await fetchWithTimeout(
        `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(created.id)}?fields=status_code&access_token=${encodeURIComponent(token)}`
      );
      if (statusRes.ok) {
        const statusData = await statusRes.json().catch(() => ({}));
        const code = String(statusData?.status_code || '').toUpperCase();
        if (code === 'FINISHED') break;
        if (code === 'ERROR' || code === 'EXPIRED') {
          return { status: 'failed', reason: `Instagram media container ${code} for ${imageUrl}` };
        }
      }
      await new Promise((resolve) => setTimeout(resolve, 2500));
    }

    const pubRes = await fetchWithTimeout(
      `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(igId)}/media_publish`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creation_id: created.id, access_token: token }),
      }
    );
    const pub = await pubRes.json().catch(() => ({}));
    if (!pubRes.ok) return { status: 'failed', reason: pub?.error?.message || `HTTP ${pubRes.status}` };
    return { status: 'published', id: pub.id, imageUrl };
  } catch (err) {
    return { status: 'failed', reason: err?.message || 'Network error' };
  }
}

async function publishToInstagramReel(caption, publicVideoUrl) {
  const pageId = (process.env.FACEBOOK_PAGE_ID || '').trim();
  let igId = (process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID || '').trim();
  const token = (
    process.env.INSTAGRAM_ACCESS_TOKEN ||
    process.env.FACEBOOK_PAGE_ACCESS_TOKEN ||
    process.env.META_SYSTEM_USER_TOKEN ||
    ''
  ).trim();
  const version = (process.env.META_GRAPH_VERSION || 'v27.0').trim();
  if (!token) return { status: 'skipped', reason: 'Missing Instagram/Meta access token' };
  if (!publicVideoUrl) return { status: 'skipped', reason: 'No public MP4 URL available for Instagram Reel' };

  try {
    if (!igId && pageId) {
      const lookup = await fetchWithTimeout(
        `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(pageId)}?fields=instagram_business_account&access_token=${encodeURIComponent(token)}`
      );
      if (lookup.ok) {
        const data = await lookup.json();
        igId = String(data?.instagram_business_account?.id || '').trim();
      }
    }
    if (!igId) return { status: 'skipped', reason: 'Could not resolve INSTAGRAM_BUSINESS_ACCOUNT_ID' };

    const createRes = await fetchWithTimeout(
      `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(igId)}/media`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          media_type: 'REELS',
          video_url: publicVideoUrl,
          caption,
          share_to_feed: true,
          access_token: token,
        }),
      }
    );
    const created = await createRes.json().catch(() => ({}));
    if (!createRes.ok || !created.id) {
      return { status: 'failed', reason: created?.error?.message || `HTTP ${createRes.status}` };
    }

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const statusRes = await fetchWithTimeout(
        `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(created.id)}?fields=status_code&access_token=${encodeURIComponent(token)}`
      );
      const statusData = await statusRes.json().catch(() => ({}));
      if (!statusRes.ok) {
        return { status: 'failed', reason: `Instagram Reel status HTTP ${statusRes.status}` };
      }
      const status = String(statusData?.status_code || '').toUpperCase();
      if (status === 'FINISHED') break;
      if (status === 'ERROR') {
        return { status: 'failed', reason: 'Instagram could not process the uploaded Reel video' };
      }
      if (attempt === 9) return { status: 'failed', reason: 'Instagram Reel processing timed out' };
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }

    const publishRes = await fetchWithTimeout(
      `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(igId)}/media_publish`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creation_id: created.id, access_token: token }),
      }
    );
    const published = await publishRes.json().catch(() => ({}));
    if (!publishRes.ok) {
      return { status: 'failed', reason: published?.error?.message || `HTTP ${publishRes.status}` };
    }
    return { status: 'published', id: published.id, type: 'reel', videoUrl: publicVideoUrl };
  } catch (err) {
    return { status: 'failed', reason: err?.message || 'Network error' };
  }
}

async function publishToFacebookVideo(message, videoPath) {
  const pageId = (process.env.FACEBOOK_PAGE_ID || '').trim();
  const pageToken = (process.env.FACEBOOK_PAGE_ACCESS_TOKEN || '').trim();
  const uploadToken = (process.env.META_SYSTEM_USER_TOKEN || pageToken).trim();
  const appId = (process.env.META_APP_ID || process.env.FACEBOOK_APP_ID || '').trim();
  const version = (process.env.META_GRAPH_VERSION || 'v27.0').trim();
  if (!pageId || !pageToken || !appId) {
    return { status: 'skipped', reason: 'Missing FACEBOOK_PAGE_ID, FACEBOOK_PAGE_ACCESS_TOKEN, or META_APP_ID' };
  }
  if (!fs.existsSync(videoPath)) return { status: 'skipped', reason: 'Generated MP4 file is missing' };

  try {
    const video = fs.readFileSync(videoPath);
    const startUrl = new URL(`https://graph.facebook.com/${version}/${encodeURIComponent(appId)}/uploads`);
    startUrl.searchParams.set('file_name', path.basename(videoPath));
    startUrl.searchParams.set('file_length', String(video.length));
    startUrl.searchParams.set('file_type', 'video/mp4');
    startUrl.searchParams.set('access_token', uploadToken);
    const startRes = await fetchWithTimeout(startUrl, { method: 'POST' }, 30000);
    const started = await startRes.json().catch(() => ({}));
    if (!startRes.ok || !started.id) {
      return { status: 'failed', reason: started?.error?.message || `Upload initialization HTTP ${startRes.status}` };
    }

    const uploadRes = await fetchWithTimeout(
      `https://graph.facebook.com/${version}/${encodeURIComponent(started.id)}`,
      {
        method: 'POST',
        headers: {
          Authorization: `OAuth ${uploadToken}`,
          file_offset: '0',
          'Content-Type': 'application/octet-stream',
        },
        body: video,
      },
      120000
    );
    const uploaded = await uploadRes.json().catch(() => ({}));
    if (!uploadRes.ok || !uploaded.h) {
      return { status: 'failed', reason: uploaded?.error?.message || `Video upload HTTP ${uploadRes.status}` };
    }

    const form = new FormData();
    form.append('fbuploader_video_file_chunk', uploaded.h);
    form.append('description', message);
    form.append('title', 'CodesNStack Software Development Story');
    form.append('published', 'true');
    form.append('access_token', pageToken);
    const publishRes = await fetchWithTimeout(
      `https://graph.facebook.com/${version}/${encodeURIComponent(pageId)}/videos`,
      { method: 'POST', body: form },
      60000
    );
    const published = await publishRes.json().catch(() => ({}));
    if (!publishRes.ok || !published.id) {
      return { status: 'failed', reason: published?.error?.message || `Video publication HTTP ${publishRes.status}` };
    }
    return { status: 'published', id: published.id, type: 'video' };
  } catch (err) {
    return { status: 'failed', reason: err?.message || 'Network error' };
  }
}

async function publishToLinkedIn(text, videoPath = '') {
  const token = (process.env.LINKEDIN_PUBLISH_ACCESS_TOKEN || '').trim();
  const rawOrg = (process.env.LINKEDIN_ORG_URN || '').trim();
  const version = (process.env.LINKEDIN_API_VERSION || '202611').trim();
  if (!token || !rawOrg) {
    return { status: 'skipped', reason: 'Missing LINKEDIN_PUBLISH_ACCESS_TOKEN or LINKEDIN_ORG_URN' };
  }
  if (videoPath && !fs.existsSync(videoPath)) {
    return { status: 'skipped', reason: 'Generated MP4 file is missing' };
  }
  const orgUrn = /^\d+$/.test(rawOrg) ? `urn:li:organization:${rawOrg}` : rawOrg;
  const headers = {
    Authorization: `Bearer ${token}`,
    'LinkedIn-Version': version,
    'X-Restli-Protocol-Version': '2.0.0',
    'Content-Type': 'application/json',
  };

  try {
    let media;
    if (videoPath && fs.existsSync(videoPath)) {
      const bytes = fs.readFileSync(videoPath);
      const initRes = await fetchWithTimeout(
        'https://api.linkedin.com/rest/videos?action=initializeUpload',
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            initializeUploadRequest: {
              owner: orgUrn,
              fileSizeBytes: bytes.length,
              uploadCaptions: false,
              uploadThumbnail: false,
            },
          }),
        },
        30000
      );
      const init = await initRes.json().catch(() => ({}));
      const upload = init?.value;
      if (!initRes.ok || !upload?.video || !Array.isArray(upload?.uploadInstructions)) {
        return { status: 'failed', reason: `LinkedIn video upload initialization HTTP ${initRes.status}` };
      }
      const uploadedPartIds = [];
      for (const instruction of upload.uploadInstructions) {
        const first = Number(instruction.firstByte);
        const last = Number(instruction.lastByte);
        if (!instruction.uploadUrl || !Number.isInteger(first) || !Number.isInteger(last) || first < 0 || last < first || last >= bytes.length) {
          return { status: 'failed', reason: 'LinkedIn returned invalid video upload instructions' };
        }
        const partRes = await fetchWithTimeout(
          instruction.uploadUrl,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/octet-stream' },
            body: bytes.subarray(first, last + 1),
          },
          120000
        );
        const etag = partRes.headers.get('etag');
        if (!partRes.ok || !etag) {
          return { status: 'failed', reason: `LinkedIn video chunk upload HTTP ${partRes.status}` };
        }
        uploadedPartIds.push(etag.replace(/^"|"$/g, ''));
      }
      const finalizeRes = await fetchWithTimeout(
        'https://api.linkedin.com/rest/videos?action=finalizeUpload',
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            finalizeUploadRequest: {
              video: upload.video,
              uploadToken: upload.uploadToken,
              uploadedPartIds,
            },
          }),
        },
        30000
      );
      if (!finalizeRes.ok) return { status: 'failed', reason: `LinkedIn video finalization HTTP ${finalizeRes.status}` };
      media = { title: 'CodesNStack Software Development Story', id: upload.video };
    }

    const postBody = {
      author: orgUrn,
      commentary: text,
      visibility: 'PUBLIC',
      distribution: {
        feedDistribution: 'MAIN_FEED',
        targetEntities: [],
        thirdPartyDistributionChannels: [],
      },
      ...(media ? { content: { media } } : {}),
      lifecycleState: 'PUBLISHED',
      isReshareDisabledByAuthor: false,
    };
    const response = await fetchWithTimeout(
      'https://api.linkedin.com/rest/posts',
      { method: 'POST', headers, body: JSON.stringify(postBody) },
      30000
    );
    if (!response.ok) return { status: 'failed', reason: `LinkedIn post HTTP ${response.status}` };
    return {
      status: 'published',
      id: response.headers.get('x-restli-id') || '',
      type: media ? 'video' : 'text',
    };
  } catch (err) {
    return { status: 'failed', reason: err?.message || 'Network error' };
  }
}

// === MAIN EXECUTION ===
const publishOnly = process.argv.includes('--publish-from-latest');
const noPublish = process.argv.includes('--no-publish');
const imagesOnly = process.argv.includes('--images-only');

if (publishOnly) {
  if (!fs.existsSync(jsonPath)) {
    console.warn('[social-daily] --publish-from-latest skipped: docs/social-daily-posts.json missing.');
    process.exit(0);
  }
  const latest = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const pubDate = latest.date || today;
  const fbFile = latest.mediaResults?.facebook?.file || '';
  const igFile = latest.mediaResults?.instagram?.file || '';
  const fbImagePath = fbFile ? path.join(socialMediaDir, 'facebook', pubDate, fbFile) : '';
  const igPublicUrl = igFile ? buildPublicGithubImageUrl('instagram', pubDate, igFile) : '';
  const videoFile = latest.videoAsset?.file || `social-media/generated/${pubDate}/software-development-benefits-9x16.mp4`;
  const videoPath = path.join(root, videoFile);
  const publicVideoUrl = fs.existsSync(videoPath) ? buildPublicGithubAssetUrl(videoFile) : '';
  const videoCaption = cleanSocialCopy(latest.facebook || latest.instagram || latest.linkedin || '');

  const publishResults = shouldPublish && !noPublish
    ? {
        facebook: {
          ...await publishToFacebook(cleanSocialCopy(latest.facebook), fbImagePath),
          video: imagesOnly ? { status: 'deferred_to_video_workflow' } : await publishToFacebookVideo(videoCaption, videoPath),
        },
        instagram: {
          ...await publishToInstagram(cleanSocialCopy(latest.instagram), igPublicUrl),
          video: imagesOnly ? { status: 'deferred_to_video_workflow' } : await publishToInstagramReel(videoCaption, publicVideoUrl),
        },
        linkedin: {
          ...await publishToLinkedIn(cleanSocialCopy(latest.linkedin)),
          video: imagesOnly ? { status: 'deferred_to_video_workflow' } : await publishToLinkedIn(videoCaption, videoPath),
        },
      }
    : {
        facebook: {
          status: noPublish ? 'pending_publish' : 'draft_only',
          video: { status: noPublish ? 'pending_publish' : 'draft_only' },
        },
        instagram: {
          status: noPublish ? 'pending_publish' : 'draft_only',
          video: { status: noPublish ? 'pending_publish' : 'draft_only' },
        },
        linkedin: {
          status: noPublish ? 'pending_publish' : 'draft_only',
          video: { status: noPublish ? 'pending_publish' : 'draft_only' },
        },
      };

  latest.publishResults = publishResults;
  fs.writeFileSync(jsonPath, JSON.stringify(latest, null, 2), 'utf8');
  console.log(`[social-daily] Publish-from-latest=${JSON.stringify(publishResults)}`);
  process.exit(0);
}

console.log(
  `[social-daily] Starting ${today} (${slot.toUpperCase()} UTC) | freeMode=${freeMode} | autoPublish=${shouldPublish && !noPublish} | runKey=${runKey}`
);

const posts = await generateDailyPosts();
const currentKeyDataPoints = Array.isArray(posts.keyDataPoints) ? posts.keyDataPoints : [];
const currentGraphic = posts.graphic && typeof posts.graphic === 'object' ? posts.graphic : {};
posts.linkedin = formatPostWithLinksAndHashtags(PROMPT_LINK_FIX(posts.linkedin));
posts.instagram = formatPostWithLinksAndHashtags(PROMPT_LINK_FIX(posts.instagram));
posts.facebook = formatPostWithLinksAndHashtags(PROMPT_LINK_FIX(posts.facebook));

// 1. Generate images FIRST so Facebook can upload the actual PNG and Instagram gets the exact file reference
const mediaResults = {};
const mediaPaths = {};
for (const platform of ['linkedin', 'instagram', 'facebook']) {
  const pDir = path.join(socialMediaDir, platform);
  const dateDir = path.join(pDir, today);
  fs.mkdirSync(dateDir, { recursive: true });

  const fallbackImg = path.join(pDir, `codesnstack-${platform}.jpg`);
  const generatedImgPath = path.join(dateDir, `codesnstack-${platform}-${runKey}.png`);
  const imgInfo = await generatePlatformImage(
    platform,
    posts.theme,
    generatedImgPath,
    fallbackImg
  );
  mediaResults[platform] = imgInfo;
  mediaPaths[platform] = imgInfo.file ? path.join(dateDir, imgInfo.file) : fallbackImg;
}

// 1b. Generate one serialized photoreal story episode and render it for each social format.
const VIDEO_FORMATS = [
  { key: 'reels-9x16', label: 'IG Reels / FB Reels / TikTok / YouTube Shorts', width: 1080, height: 1920 },
  { key: 'feed-1x1', label: 'Instagram / Facebook / LinkedIn Feed', width: 1080, height: 1080 },
  { key: 'landscape-16x9', label: 'LinkedIn / YouTube / Website', width: 1280, height: 720 },
];
const videoResults = {};
let videoStoryboard = null;
let storyEpisode = null;
let episodePost = '';
let generatedSceneImages = [];
let storyArchivePaths = [];
let storyStateCommitted = false;
if (process.env.DISABLE_AI_STORY_VIDEOS !== 'true') {
try {
  let storyState = createEmptyStoryState();
  if (fs.existsSync(storySeriesPath)) {
    storyState = JSON.parse(fs.readFileSync(storySeriesPath, 'utf8'));
    if (
      storyState?.version !== 1 ||
      !Array.isArray(storyState.completedSeries) ||
      (storyState.currentSeries && !Array.isArray(storyState.currentSeries.episodes))
    ) {
      throw new Error('docs/social-story-series.json has an unsupported or invalid format.');
    }
  }
  const storyContext = getNextStoryContext(storyState);
  videoStoryboard = await directVideoStoryboard({
    theme: posts.theme,
    pillar: posts.pillar || targetPillar,
    keyDataPoints: currentKeyDataPoints,
    recentThemes,
    storyContext,
  });
  videoStoryboard.episodeNumber = storyContext.episodeNumber;
  videoStoryboard.episodeCount = storyContext.episodeCount;
  videoStoryboard.seriesId =
    storyContext.series?.id || `series-${String(storyContext.seriesNumber).padStart(4, '0')}`;
  console.log(
    `[social-daily] Story ${videoStoryboard.seriesId} episode ${storyContext.episodeNumber}/${storyContext.episodeCount}: ${videoStoryboard.episodeTitle} | provider=${videoStoryboard.provider}`
  );
  const storyDirectory = path.join(socialMediaDir, 'stories', today);
  fs.mkdirSync(storyDirectory, { recursive: true });
  const episodeFile = `${runKey}-episode-${String(storyContext.episodeNumber).padStart(2, '0')}`;
  generatedSceneImages = await generateStorySceneImages({
    storyboard: videoStoryboard,
    outputDirectory: storyDirectory,
    filePrefix: episodeFile,
  });
  const relativeSceneImages = generatedSceneImages.map((image) =>
    path.relative(root, image.path).split(path.sep).join('/')
  );

  const videosDir = path.join(socialMediaDir, 'videos', today);
  fs.mkdirSync(videosDir, { recursive: true });
  for (const fmt of VIDEO_FORMATS) {
    const videoOutPath = path.join(videosDir, `codesnstack-${fmt.key}-${runKey}.mp4`);
    videoResults[fmt.key] = await renderBrandedSocialVideo({
      theme: posts.theme,
      pillar: posts.pillar || targetPillar,
      date: today,
      width: fmt.width,
      height: fmt.height,
      episodeNumber: storyContext.episodeNumber,
      storyboard: videoStoryboard,
      sceneImages: generatedSceneImages,
      durationMs: 30000,
      outPath: videoOutPath,
    });
    if (fmt.key === 'reels-9x16' && (!videoResults[fmt.key].generated || !videoResults[fmt.key].audio)) {
      throw new Error('The primary story Reel was not generated with a verified voiceover track.');
    }
  }
  storyState = recordStoryEpisode(storyState, {
    storyboard: videoStoryboard,
    episodeNumber: storyContext.episodeNumber,
    date: today,
    pillar: posts.pillar || targetPillar,
    sceneImages: relativeSceneImages,
    videoResults,
  });

  const storyJsonPath = path.join(storyDirectory, `${episodeFile}.json`);
  const storyMarkdownPath = path.join(storyDirectory, `${episodeFile}.md`);
  storyArchivePaths = [storyJsonPath, storyMarkdownPath];
  const reelPath = `social-media/videos/${today}/${videoResults['reels-9x16'].file}`;
  episodePost = [
    `🎬 ${videoStoryboard.seriesTitle} — Episode ${storyContext.episodeNumber}/${storyContext.episodeCount}: ${videoStoryboard.episodeTitle}`,
    '',
    `Illustrative scenario: ${videoStoryboard.episodeSummary}`,
    '',
    storyContext.episodeNumber < storyContext.episodeCount
      ? `Next episode: ${videoStoryboard.endingHook}`
      : 'This story arc is complete. The next series will follow a different business and challenge.',
    '',
    `This is a fictional example, not a client testimonial. CodesNStack helps teams plan and build ${posts.pillar || targetPillar}.`,
    'Explore our services and book a technical consultation at https://codesnstack.com',
    '',
    '#CodesNStack #SoftwareServices #BusinessAutomation #DigitalTransformation',
  ].join('\n');
  storyEpisode = {
    seriesId: videoStoryboard.seriesId,
    seriesTitle: videoStoryboard.seriesTitle,
    episodeNumber: storyContext.episodeNumber,
    episodeCount: storyContext.episodeCount,
    episodeTitle: videoStoryboard.episodeTitle,
    episodeSummary: videoStoryboard.episodeSummary,
    endingHook: videoStoryboard.endingHook,
    voiceoverScript: videoStoryboard.voiceoverScript,
    post: episodePost,
    video: reelPath,
    sceneImages: relativeSceneImages,
    storyFile: `social-media/stories/${today}/${episodeFile}.md`,
  };
  fs.writeFileSync(
    storyJsonPath,
    JSON.stringify({ ...storyEpisode, storyboard: videoStoryboard, videoResults }, null, 2),
    'utf8'
  );
  fs.writeFileSync(
    storyMarkdownPath,
    `# ${videoStoryboard.seriesTitle} — Episode ${storyContext.episodeNumber}/${storyContext.episodeCount}: ${videoStoryboard.episodeTitle}\n\n${episodePost}\n\n**Voiceover**\n\n> ${videoStoryboard.voiceoverScript}\n\n**Video:** [${path.basename(reelPath)}](../../videos/${today}/${path.basename(reelPath)})\n\n**Photoreal scenes:** ${relativeSceneImages.map((image) => `\`${path.basename(image)}\``).join(', ')}\n`,
    'utf8'
  );
  fs.writeFileSync(storySeriesPath, JSON.stringify(storyState, null, 2), 'utf8');
  storyStateCommitted = true;
  console.log(`[social-daily] Multi-format videos: ${JSON.stringify(videoResults)}`);
} catch (err) {
  if (!storyStateCommitted) {
    for (const image of generatedSceneImages) {
      if (fs.existsSync(image.path)) fs.rmSync(image.path, { force: true });
    }
    for (const result of Object.values(videoResults)) {
      if (result?.generated && result.file) {
        const videoPath = path.join(socialMediaDir, 'videos', today, result.file);
        if (fs.existsSync(videoPath)) fs.rmSync(videoPath, { force: true });
        result.generated = false;
        result.file = null;
        result.audio = 'none';
        result.source = 'episode-not-saved';
      }
    }
    for (const archivePath of storyArchivePaths) {
      if (fs.existsSync(archivePath)) fs.rmSync(archivePath, { force: true });
    }
    storyEpisode = null;
    episodePost = '';
  }
  console.warn('[social-daily] Story episode was not completed:', err?.message || err);
}
}

// 2. Publish (unless deferred to --publish-from-latest after git push)
const doPublishNow = shouldPublish && !noPublish;
const videoRelativePath = `social-media/generated/${today}/software-development-benefits-9x16.mp4`;
const videoPath = path.join(root, videoRelativePath);
const videoAsset = fs.existsSync(videoPath)
  ? {
      file: videoRelativePath,
      url: buildPublicGithubAssetUrl(videoRelativePath),
      status: 'ready',
      report: `social-media/generated/${today}/story-video-report.json`,
    }
  : { file: '', url: '', status: 'not_generated' };
const publishResults = doPublishNow
  ? {
      facebook: {
        ...await publishToFacebook(posts.facebook, mediaPaths.facebook),
        video: await publishToFacebookVideo(posts.facebook, videoPath),
      },
      instagram: {
        ...await publishToInstagram(
          posts.instagram,
          mediaResults.instagram?.file
            ? buildPublicGithubImageUrl('instagram', today, mediaResults.instagram.file)
            : ''
        ),
        video: await publishToInstagramReel(
          posts.instagram,
          videoAsset.url
        ),
      },
      linkedin: {
        ...await publishToLinkedIn(posts.linkedin),
        video: await publishToLinkedIn(posts.linkedin, videoPath),
      },
    }
  : {
      facebook: {
        status: noPublish ? 'pending_publish' : 'draft_only',
        video: { status: noPublish ? 'pending_publish' : 'draft_only' },
      },
      instagram: {
        status: noPublish ? 'pending_publish' : 'draft_only',
        video: { status: noPublish ? 'pending_publish' : 'draft_only' },
      },
      linkedin: {
        status: noPublish ? 'pending_publish' : 'draft_only',
        video: { status: noPublish ? 'pending_publish' : 'draft_only' },
      },
    };

for (const platform of ['linkedin', 'instagram', 'facebook']) {
  const pDir = path.join(socialMediaDir, platform);
  const dateDir = path.join(pDir, today);
  const imgInfo = mediaResults[platform];

  const relImagePath = imgInfo.file
    ? `social-media/${platform}/${today}/${imgInfo.file}`
    : `social-media/${platform}/codesnstack-${platform}.jpg`;

  const dataPointsBlock =
    Array.isArray(posts.keyDataPoints) && posts.keyDataPoints.length
      ? `\n### Key Data Points\n${posts.keyDataPoints.map((d) => `- ${d}`).join('\n')}\n`
      : '';

  const content = `# CodesNStack ${platform.toUpperCase()} Post (${today} · ${slot.toUpperCase()} UTC)

_Theme:_ **${posts.theme}**  
_Pillar:_ ${posts.pillar || targetPillar}  
_Provider:_ \`${posts.provider}\`  
_Publish Status:_ \`${publishResults[platform].status}\`  
_Video Publish Status:_ \`${publishResults[platform].video?.status || 'not generated'}\`  
_Image:_ \`${relImagePath}\` (\`${imgInfo.source}\`)

---

${posts[platform]}
${dataPointsBlock}
### Full Services Covered
${FULL_SERVICES_CATALOG.map((s) => `- ${s}`).join('\n')}
`;
  fs.writeFileSync(path.join(dateDir, 'post.md'), content, 'utf8');
  fs.writeFileSync(
    path.join(dateDir, 'post.json'),
    JSON.stringify(
      {
        date: today,
        slot,
        runKey,
        platform,
        pillar: posts.pillar || targetPillar,
        theme: posts.theme,
        keyDataPoints: posts.keyDataPoints || [],
        visualBrief: posts.visualBrief || '',
        provider: posts.provider,
        freeMode,
        status: publishResults[platform].status,
        publishDetail: publishResults[platform],
        image: relImagePath,
        imageSource: imgInfo.source,
        caption: posts[platform],
      },
      null,
      2
    ),
    'utf8'
  );
  fs.writeFileSync(path.join(pDir, 'latest.md'), content, 'utf8');
}

const record = {
  date: today,
  slot,
  runKey,
  freeMode,
  ...posts,
  mediaResults,
  videoResults,
  videoAsset,
  videoStoryboard,
  storyEpisode,
  episodePost,
  publishResults,
};
fs.mkdirSync(docsDir, { recursive: true });
fs.writeFileSync(jsonPath, JSON.stringify(record, null, 2), 'utf8');
fs.writeFileSync(
  mdPath,
  `# CodesNStack Daily Social Posts (${today} · ${slot.toUpperCase()} UTC)

_Theme:_ **${posts.theme}**  
_Provider:_ \`${posts.provider}\` | _Free Mode:_ \`${freeMode}\`

_9:16 MP4:_ \`${videoAsset.status}\` ${videoAsset.url || videoAsset.file || ''}

## LinkedIn (post: ${publishResults.linkedin.status} · video: ${publishResults.linkedin.video?.status || 'not generated'} · image: ${mediaResults.linkedin.source})
${posts.linkedin}

## Instagram (post: ${publishResults.instagram.status} · video: ${publishResults.instagram.video?.status || 'not generated'} · image: ${mediaResults.instagram.source})
${posts.instagram}

## Facebook (post: ${publishResults.facebook.status} · video: ${publishResults.facebook.video?.status || 'not generated'} · image: ${mediaResults.facebook.source})
${posts.facebook}

${storyEpisode ? `## Story Episode ${storyEpisode.episodeNumber}/${storyEpisode.episodeCount}: ${storyEpisode.episodeTitle}

${episodePost}

_Video:_ \`${storyEpisode.video}\` · _Voice:_ \`${videoResults['reels-9x16']?.audio || 'unavailable'}\` · _Duration:_ \`${videoResults['reels-9x16']?.durationSeconds ?? 'unavailable'}s\`
` : `## Story Episode\n\nThe narrated portrait MP4 is generated locally in the same scheduled run and published as native video/Reel content where platform credentials permit. This run did not create an additional episode narrative.\n`}
`,
  'utf8'
);

// Generate real branded PDF report with embedded platform graphics
const socialReportsDir = path.join(docsDir, 'social-reports');
fs.mkdirSync(socialReportsDir, { recursive: true });
const pdfLatestPath = path.join(docsDir, 'social-daily-report.pdf');
const pdfArchivePath = path.join(socialReportsDir, `social-report-${today}-${slot}.pdf`);

try {
  const sectionsHtml = ['linkedin', 'instagram', 'facebook']
    .map((platform) => {
      const m = mediaResults[platform];
      const imgFile = m?.file ? path.join(socialMediaDir, platform, today, m.file) : null;
      let imgTag = '';
      if (imgFile && fs.existsSync(imgFile)) {
        const mime = imgFile.endsWith('.png') ? 'image/png' : imgFile.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
        const b64 = fs.readFileSync(imgFile).toString('base64');
        imgTag = `<img class="img-preview" src="data:${mime};base64,${b64}" alt="${platform} graphic" />`;
      }
      return `<div class="section">
        <h2>${platform.toUpperCase()} <span class="badge">Post: ${escapeHtml(publishResults[platform].status)}</span> <span class="badge">Video: ${escapeHtml(publishResults[platform].video?.status || 'not generated')}</span> <span class="badge">${escapeHtml(m?.source || 'none')}</span></h2>
        <p class="pre">${escapeHtml(posts[platform])}</p>
        ${imgTag}
      </div>`;
    })
    .join('\n');

  const dataHtml = currentKeyDataPoints.length
    ? `<div class="section"><h2>Key Data Points</h2><ul>${currentKeyDataPoints.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}</ul></div>`
    : '';

  await renderHtmlPdf({
    title: `Social Media Campaign Report — ${posts.theme}`,
    subtitle: `Date: ${today} (${slot.toUpperCase()} UTC) • Pillar: ${targetPillar} • AI Provider: ${posts.provider}`,
    htmlBody: `${sectionsHtml}\n${dataHtml}`,
    outPath: pdfArchivePath,
  });
  fs.copyFileSync(pdfArchivePath, pdfLatestPath);
  console.log(`[social-daily] Saved PDF report: docs/social-daily-report.pdf & docs/social-reports/social-report-${today}-${slot}.pdf`);
} catch (err) {
  console.warn('[social-daily] PDF report skipped:', err?.message || err);
} finally {
  await closeBrandMediaBrowser();
}

console.log(`[social-daily] Done! provider=${posts.provider} | media=${JSON.stringify(mediaResults)}`);
console.log(`[social-daily] Publish=${JSON.stringify(publishResults)}`);

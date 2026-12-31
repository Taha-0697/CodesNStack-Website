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

const nvidiaKey = (
  process.env.NVIDIA_API_KEY ||
  process.env.NVDIA_API_KEY ||
  process.env.OPENCODE_API_KEY_NVDIA ||
  ''
).trim();

const IMAGE_SPECS = {
  linkedin: { openaiSize: '1536x1024', dalleSize: '1792x1024', width: 1344, height: 768 },
  instagram: { openaiSize: '1024x1024', dalleSize: '1024x1024', width: 1024, height: 1024 },
  facebook: { openaiSize: '1536x1024', dalleSize: '1792x1024', width: 1344, height: 768 },
};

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
      'Minimalist dark Obsidian Navy #060913 isometric 3D glass layers with glowing Indigo #4F46E5, Cyan #06B6D4, and Emerald #10B981 accents, representing modular enterprise software architecture.',
    theme: `${shortTopic} (${today} ${slot.toUpperCase()})`,
    linkedin: `Most growing companies don't stall from lack of demand—they stall because their systems can't keep up.\n\nToday's spotlight: **${shortTopic}**.\n\nKey benchmarks our architects plan around:\n• MVP delivery: 4–8 weeks with modular milestones\n• Web performance: targeting LCP < 2.5s & mobile-first UX\n• Ops integration: connecting ERPs, CRMs, WhatsApp & AI workflows\n\nCodesNStack supports both end-to-end delivery and flexible consulting across SaaS, Custom & Odoo ERPs, React/Next.js/.NET Core/Laravel, iOS/Android/Flutter, Shopify, WordPress, AI chatbots, cloud DevOps, SEO, and QA.\n\nBook a strategic consultation at https://codesnstack.com\n\n#CodesNStack #SoftwareServices #DigitalTransformation #B2BTech`,
    instagram: `${shortTopic}—built with architecture, not guesswork.\n\n• 4–8 wk typical MVP sprints\n• Fast UX targeting LCP < 2.5s\n• ERPs, Apps, AI, Cloud, SEO & E-Commerce\n\nBook your consultation via the link in bio or visit codesnstack.com.\n\n#CodesNStack #WebDevelopment #MobileApps #OdooERP #AIAutomation #Shopify #WordPress`,
    facebook: `Ready to upgrade how your business operates? Let's talk about **${shortTopic}**.\n\nPractical standards that matter:\n• Shippable milestones every week (typical MVPs in 4–8 weeks)\n• Mobile-first speed & technical SEO built in\n• Full-service & flexible engineering support across ERPs, Odoo, web & mobile apps, Shopify, WordPress, AI chatbots, cloud DevOps, APIs & QA\n\nVisit https://codesnstack.com to schedule your free consultation!\n\n#CodesNStack #SoftwareConsultation #BusinessGrowth #TechSolutions`,
  };
}

async function tryOpenAiImage(openaiKey, model, prompt, size, outPath) {
  const res = await fetchWithTimeout(
    'https://api.openai.com/v1/images/generations',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({ model, prompt, size, n: 1 }),
    },
    60000
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.warn(`[social-daily] OpenAI image (${model}) HTTP ${res.status}: ${errText.slice(0, 180)}`);
    return null;
  }
  const json = await res.json();
  const b64 = json?.data?.[0]?.b64_json;
  if (b64) {
    fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
    return { generated: true, file: path.basename(outPath), source: `openai:${model}` };
  }
  const imgUrl = json?.data?.[0]?.url;
  if (imgUrl) {
    const imgRes = await fetchWithTimeout(imgUrl, {}, 25000);
    if (imgRes.ok) {
      const arr = await imgRes.arrayBuffer();
      fs.writeFileSync(outPath, Buffer.from(arr));
      return { generated: true, file: path.basename(outPath), source: `openai:${model}-url` };
    }
  }
  return null;
}

const PROMPT_LINK_FIX = (text) =>
  String(text || '').replace(/\[link\]|\[website\]|\[url\]/gi, 'https://codesnstack.com');

async function tryOpenRouterImage(apiKey, model, prompt, outPath) {
  const res = await fetchWithTimeout(
    'https://openrouter.ai/api/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': 'https://codesnstack.com',
        'X-Title': 'CodesNStack Social Automation',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        modalities: ['image', 'text'],
      }),
    },
    60000
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.warn(`[social-daily] OpenRouter image (${model}) HTTP ${res.status}: ${errText.slice(0, 180)}`);
    return null;
  }
  const json = await res.json();
  const msg = json?.choices?.[0]?.message;
  const imgUrl =
    msg?.images?.[0]?.image_url?.url ||
    msg?.images?.[0]?.url ||
    (Array.isArray(msg?.content)
      ? msg.content.find((c) => c?.type === 'image_url')?.image_url?.url
      : null);

  if (!imgUrl || typeof imgUrl !== 'string') {
    console.warn(`[social-daily] OpenRouter image (${model}) returned no image payload.`);
    return null;
  }

  if (imgUrl.startsWith('data:image/')) {
    const base64 = imgUrl.split(',')[1];
    if (base64) {
      fs.writeFileSync(outPath, Buffer.from(base64, 'base64'));
      return { generated: true, file: path.basename(outPath), source: `openrouter:${model}` };
    }
  } else if (/^https?:\/\//i.test(imgUrl)) {
    const imgRes = await fetchWithTimeout(imgUrl, {}, 25000);
    if (imgRes.ok) {
      const arr = await imgRes.arrayBuffer();
      fs.writeFileSync(outPath, Buffer.from(arr));
      return { generated: true, file: path.basename(outPath), source: `openrouter:${model}` };
    }
  }
  return null;
}

async function generatePlatformImage(platform, theme, visualBrief, outPath, fallbackPath) {
  const spec = IMAGE_SPECS[platform];
  const prompt = [
    `Sleek dark-mode enterprise technology visual for CodesNStack on ${platform.toUpperCase()}.`,
    `Concept: ${visualBrief || theme}.`,
    'Color palette: deep Obsidian Navy #060913 background, glowing Indigo #4F46E5, Cyan #06B6D4, and subtle Emerald #10B981 light accents.',
    'Composition: clean minimalist 3D isometric glass stacked layers, high contrast, studio lighting, ultra-sharp editorial render.',
    'STRICT: Do NOT include any text, letters, numbers, words, watermarks, or fake logos anywhere in the image.',
  ].join(' ');

  if (!freeMode && process.env.SOCIAL_GENERATE_IMAGES !== 'false') {
    // 1. OpenRouter live image models (works when OPENROUTER_API_KEY has >= $1 balance)
    const openrouterKey = (process.env.OPENROUTER_API_KEY || '').trim();
    if (openrouterKey) {
      const preferred = process.env.OPENROUTER_IMAGE_MODEL || 'google/gemini-2.5-flash-image';
      const candidates = [preferred, 'google/gemini-3.1-flash-lite-image'].filter(
        (m, i, arr) => m && arr.indexOf(m) === i
      );
      for (const model of candidates) {
        try {
          const r = await tryOpenRouterImage(openrouterKey, model, prompt, outPath);
          if (r) return r;
        } catch (err) {
          console.warn(`[social-daily] OpenRouter image (${model}) error:`, err?.message || err);
        }
      }
    }

    // 2. OpenAI gpt-image-1 fallback (when credits are active)
    const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
    if (openaiKey) {
      try {
        const primaryModel = process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1';
        const r1 = await tryOpenAiImage(openaiKey, primaryModel, prompt, spec.openaiSize, outPath);
        if (r1) return r1;
      } catch (err) {
        console.warn(`[social-daily] OpenAI image error for ${platform}:`, err?.message || err);
      }
    }
  }

  // 4. Always-working dynamic branded PNG render (uses AI-generated pitch/stat/CTA + rotating color palette!)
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

async function publishToFacebook(message, imagePath = '') {
  const pageId = (process.env.FACEBOOK_PAGE_ID || '').trim();
  const token = (
    process.env.FACEBOOK_PAGE_ACCESS_TOKEN ||
    process.env.META_SYSTEM_USER_TOKEN ||
    ''
  ).trim();
  const version = (process.env.META_GRAPH_VERSION || 'v20.0').trim();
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
  const version = (process.env.META_GRAPH_VERSION || 'v20.0').trim();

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

async function publishToLinkedIn(text) {
  const token = (process.env.LINKEDIN_ACCESS_TOKEN || '').trim();
  let orgUrn = (process.env.LINKEDIN_ORG_URN || '').trim();
  if (!token || !orgUrn) {
    return { status: 'skipped', reason: 'Missing LINKEDIN_ACCESS_TOKEN or LINKEDIN_ORG_URN' };
  }
  if (/^\d+$/.test(orgUrn)) orgUrn = `urn:li:organization:${orgUrn}`;

  try {
    const res = await fetchWithTimeout('https://api.linkedin.com/v2/ugcPosts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify({
        author: orgUrn,
        lifecycleState: 'PUBLISHED',
        specificContent: {
          'com.linkedin.ugc.ShareContent': {
            shareCommentary: { text },
            shareMediaCategory: 'NONE',
          },
        },
        visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' },
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { status: 'failed', reason: json?.message || `HTTP ${res.status}` };
    return { status: 'published', id: json.id };
  } catch (err) {
    return { status: 'failed', reason: err?.message || 'Network error' };
  }
}

// === MAIN EXECUTION ===
const publishOnly = process.argv.includes('--publish-from-latest');
const noPublish = process.argv.includes('--no-publish');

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

  const publishResults = freeMode
    ? {
        facebook: { status: 'draft_only' },
        instagram: { status: 'draft_only' },
        linkedin: { status: 'draft_only' },
      }
    : {
        facebook: await publishToFacebook(cleanSocialCopy(latest.facebook), fbImagePath),
        instagram: await publishToInstagram(cleanSocialCopy(latest.instagram), igPublicUrl),
        linkedin: await publishToLinkedIn(cleanSocialCopy(latest.linkedin)),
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
    posts.visualBrief,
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

// 2. Publish (unless deferred to --publish-from-latest after git push)
const doPublishNow = shouldPublish && !noPublish;
const publishResults = doPublishNow
  ? {
      facebook: await publishToFacebook(posts.facebook, mediaPaths.facebook),
      instagram: await publishToInstagram(
        posts.instagram,
        mediaResults.instagram?.file
          ? buildPublicGithubImageUrl('instagram', today, mediaResults.instagram.file)
          : ''
      ),
      linkedin: await publishToLinkedIn(posts.linkedin),
    }
  : {
      facebook: { status: noPublish ? 'pending_publish' : 'draft_only' },
      instagram: { status: noPublish ? 'pending_publish' : 'draft_only' },
      linkedin: { status: noPublish ? 'pending_publish' : 'draft_only' },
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

## LinkedIn (${publishResults.linkedin.status} · image: ${mediaResults.linkedin.source})
${posts.linkedin}

## Instagram (${publishResults.instagram.status} · image: ${mediaResults.instagram.source})
${posts.instagram}

## Facebook (${publishResults.facebook.status} · image: ${mediaResults.facebook.source})
${posts.facebook}

${storyEpisode ? `## Story Episode ${storyEpisode.episodeNumber}/${storyEpisode.episodeCount}: ${storyEpisode.episodeTitle}

${episodePost}

_Video:_ \`${storyEpisode.video}\` · _Voice:_ \`${videoResults['reels-9x16']?.audio || 'unavailable'}\` · _Duration:_ \`${videoResults['reels-9x16']?.durationSeconds ?? 'unavailable'}s\`
` : '## Story Episode\n\nNo new episode was saved because a distinct narrated Reel could not be verified.\n'}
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
        <h2>${platform.toUpperCase()} <span class="badge">${escapeHtml(publishResults[platform].status)}</span> <span class="badge">${escapeHtml(m?.source || 'none')}</span></h2>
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

// Notify Admin WhatsApp (uses WHATSAPP_ACCESS_TOKEN or META_SYSTEM_USER_TOKEN)
const waToken = (process.env.WHATSAPP_ACCESS_TOKEN || process.env.META_SYSTEM_USER_TOKEN || '').trim();
const waPhoneId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
const waAdmin = (process.env.WHATSAPP_ADMIN_NUMBER || '96874198879').replace(/[^\d]/g, '');
const waVersion = (process.env.META_GRAPH_VERSION || 'v20.0').trim();

if (waToken && waPhoneId && waAdmin) {
  const waText = [
    `CodesNStack Social Kit (${today} ${slot.toUpperCase()})`,
    `Theme: ${posts.theme}`,
    `AI Provider: ${posts.provider}`,
    `Images: LI=${mediaResults.linkedin.source} | IG=${mediaResults.instagram.source} | FB=${mediaResults.facebook.source}`,
    `Publish: LI=${publishResults.linkedin.status} | IG=${publishResults.instagram.status} | FB=${publishResults.facebook.status}`,
    '',
    'Folder: https://github.com/Taha-0697/CodesNStack-Website/tree/main/social-media',
  ].join('\n');

  try {
    const waRes = await fetchWithTimeout(
      `https://graph.facebook.com/${encodeURIComponent(waVersion)}/${encodeURIComponent(waPhoneId)}/messages`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${waToken}`,
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: `+${waAdmin}`,
          type: 'text',
          text: { body: waText.slice(0, 3500) },
        }),
      }
    );
    const waBody = await waRes.text().catch(() => '');
    if (waRes.ok) {
      console.log(`[social-daily] WhatsApp notification sent: HTTP ${waRes.status}`);
    } else {
      console.warn(`[social-daily] WhatsApp notification failed: HTTP ${waRes.status} — ${waBody.slice(0, 300)}`);
    }
  } catch (err) {
    console.warn('[social-daily] WhatsApp notification skipped:', err?.message || err);
  }
}

console.log(`[social-daily] Done! provider=${posts.provider} | media=${JSON.stringify(mediaResults)}`);
console.log(`[social-daily] Publish=${JSON.stringify(publishResults)}`);

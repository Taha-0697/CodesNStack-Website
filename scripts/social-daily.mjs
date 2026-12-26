import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const docsDir = path.join(root, 'docs');
const mdPath = path.join(docsDir, 'social-daily-posts.md');
const jsonPath = path.join(docsDir, 'social-daily-posts.json');
const now = new Date();
const today = now.toISOString().slice(0, 10);
const slot = now.getUTCHours() < 12 ? 'am' : 'pm';

const CONTENT_PILLARS = [
  'Custom ERP vs. Off-the-Shelf SaaS ROI (manufacturing, logistics, retail)',
  'Odoo ERP Implementation, Custom Modules & Inventory Automation',
  'Mobile App Engineering (Android Kotlin, iOS Swift & Cross-Platform Flutter)',
  'AI Chatbots, LLM Integrations, RAG Knowledge Bases & 24/7 Lead Qualification',
  'n8n & Business Workflow Automation (CRM, WhatsApp, Email, Billing Sync)',
  'Next.js & React.js High-Speed Web Apps Built for SEO & Conversion',
  '.NET Core MVC, Microservices & Enterprise REST/GraphQL APIs',
  'PHP / Laravel Custom Portals, CRMs, LMS & Multi-Vendor Marketplaces',
  'WordPress, WooCommerce & Speed/Security Optimization for SMEs',
  'Shopify & Custom E-Commerce Checkout Optimization & Revenue Growth',
  'Cloud Architecture, AWS/Azure/Vercel DevOps, CI/CD & Server Management',
  'UI/UX Design Systems, Figma Prototypes & High-Converting Landing Pages',
  'Database Architecture, PostgreSQL/MSSQL Tuning & Zero-Downtime Migrations',
  'Technical SEO, Core Web Vitals, Schema/JSON-LD & Analytics Setup',
  'Application Security Hardening, OWASP Audits, RBAC & Backup Strategy',
  'MVP Prototyping, Dedicated Freelance Teams & Fractional CTO Advisory',
  'Third-Party Integrations (Stripe, PayPal, WhatsApp API, Meta, HubSpot, ERPs)',
  'Automated QA, Unit Testing & Playwright E2E Reliability Engineering',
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

function loadRecentThemes(limit = 20) {
  const seen = new Set();
  try {
    if (fs.existsSync(jsonPath)) {
      const prev = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      if (prev?.theme) seen.add(String(prev.theme).trim());
    }
    const liDir = path.join(root, 'social-media', 'linkedin');
    if (fs.existsSync(liDir)) {
      const dirs = fs
        .readdirSync(liDir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort()
        .reverse()
        .slice(0, limit);
      for (const dir of dirs) {
        const pj = path.join(liDir, dir, 'post.json');
        if (fs.existsSync(pj)) {
          const data = JSON.parse(fs.readFileSync(pj, 'utf8'));
          if (data?.theme) seen.add(String(data.theme).trim());
        }
      }
    }
  } catch {
    // Ignore unreadable history
  }
  return Array.from(seen).filter(Boolean).slice(0, limit);
}

const recentThemes = loadRecentThemes();
const dayOfYear = Math.floor(
  (Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) -
    Date.UTC(now.getUTCFullYear(), 0, 0)) /
    86400000
);
const pillarIndex = (dayOfYear * 2 + (slot === 'pm' ? 1 : 0)) % CONTENT_PILLARS.length;
const targetPillar = CONTENT_PILLARS[pillarIndex];

const avoidBlock = recentThemes.length
  ? `\nSTRICT ANTI-REPETITION RULE — DO NOT repeat or closely paraphrase any of these recent themes:\n- ${recentThemes.join('\n- ')}\n`
  : '';

const SOCIAL_PROMPT = `You are a top-tier social media director & senior brand strategist for CodesNStack (https://codesnstack.com).
Brand Identity: Logo https://codesnstack.com/logo.svg | Tagline: "SOFTWARE SERVICES" | Colors: Obsidian Navy #060913, Indigo #4F46E5, Cyan #06B6D4, Emerald #10B981.
Full Services & Freelancing Capabilities:
- ${FULL_SERVICES_CATALOG.join('\n- ')}
Markets: USA, UK, Germany, UAE, Oman, and Pakistan.

TODAY'S DATE & SLOT: ${today} (${slot.toUpperCase()} UTC)
REQUIRED CONTENT PILLAR: ${targetPillar}
${avoidBlock}
Write completely FRESH, scroll-stopping, data-rich posts (unique hook, practical benchmarks/numbers/checklist/timeline data, clear Problem -> Solution -> Outcome angle, zero fluff, zero recycled clichés). Never invent fake client names or fake proprietary stats—use realistic industry framing or concrete engineering specs/timelines/KPIs (e.g. LCP targets, sprint timelines, automation hours saved, checkout friction metrics).
Return STRICT JSON (no markdown fences) with this exact shape:
{
  "theme": "Unique punchy campaign theme (max 10 words)",
  "keyDataPoints": ["3 short concrete facts/metrics/KPIs to include or overlay on graphics"],
  "linkedin": "Executive B2B LinkedIn post (140-210 words) with strong hook, 3 data-backed bullet points, full-stack/freelance capability mention, consultation CTA, and 3-5 hashtags",
  "instagram": "Punchy visual Instagram caption (70-120 words) with engaging hook, 3 crisp bullet stats/tips, consultation CTA (link in bio), and 6-8 hashtags",
  "facebook": "Conversational, conversion-focused Facebook post (90-150 words) with practical data/timeline insight inviting businesses to book a free consultation and 3-5 hashtags"
}
Do NOT include raw phone numbers or WhatsApp links in the copy; point readers to https://codesnstack.com or our official helpline.`;

async function fetchWithTimeout(url, init, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function generateDailyPosts() {
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
  const openrouterKey = (process.env.OPENROUTER_API_KEY || '').trim();
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();

  const tryParseJson = (raw) => {
    const cleaned = String(raw || '')
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned);
    if (parsed.linkedin && parsed.instagram && parsed.facebook) return parsed;
    return null;
  };

  if (openaiKey) {
    try {
      const res = await fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
        body: JSON.stringify({
          model: process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini',
          messages: [{ role: 'user', content: SOCIAL_PROMPT }],
          temperature: 0.85,
          max_tokens: 900,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const parsed = tryParseJson(json?.choices?.[0]?.message?.content);
        if (parsed) return { provider: 'openai', pillar: targetPillar, ...parsed };
      }
    } catch {
      // Fall through to next provider
    }
  }

  if (openrouterKey) {
    try {
      const res = await fetchWithTimeout('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openrouterKey}` },
        body: JSON.stringify({
          model: process.env.OPENROUTER_CHAT_MODEL || 'openai/gpt-4o-mini',
          messages: [{ role: 'user', content: SOCIAL_PROMPT }],
          temperature: 0.85,
          max_tokens: 900,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const parsed = tryParseJson(json?.choices?.[0]?.message?.content);
        if (parsed) return { provider: 'openrouter', pillar: targetPillar, ...parsed };
      }
    } catch {
      // Fall through to next provider
    }
  }

  if (geminiKey) {
    try {
      const model = process.env.GEMINI_CHAT_MODEL || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: SOCIAL_PROMPT }] }],
          generationConfig: { temperature: 0.85, maxOutputTokens: 900 },
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const parsed = tryParseJson(json?.candidates?.[0]?.content?.parts?.[0]?.text);
        if (parsed) return { provider: 'gemini', pillar: targetPillar, ...parsed };
      }
    } catch {
      // Fall through to rotating template pool
    }
  }

  const shortTopic = targetPillar.split('(')[0].trim();
  const keyDataPoints = [
    'Typical MVP scope: 4–8 weeks with weekly shippable demos',
    'Core Web Vitals target: LCP < 2.5s for stronger search & ad conversion',
    'Automation impact: replacing manual CRM/ERP handoffs cuts repetitive admin hours',
  ];
  return {
    provider: 'template-rotated',
    pillar: targetPillar,
    keyDataPoints,
    theme: `${shortTopic} (${today} ${slot.toUpperCase()})`,
    linkedin: `Most growing companies don't stall from lack of demand—they stall because their systems can't keep up.\n\nToday's focus: **${shortTopic}**.\n\nKey benchmarks our team plans around:\n• MVP delivery: 4–8 weeks with modular milestones\n• Web performance: targeting LCP < 2.5s & strong mobile UX\n• Ops efficiency: connecting ERPs, CRMs, WhatsApp & AI to eliminate manual rework\n\nCodesNStack covers both end-to-end delivery and dedicated freelance/consulting engagements—SaaS, Custom & Odoo ERPs, React/Next.js/.NET Core/Laravel, iOS/Android/Flutter, Shopify, WordPress, AI chatbots, cloud DevOps, SEO, and QA automation.\n\nBook a strategic consultation at https://codesnstack.com\n\n#CodesNStack #SoftwareServices #FreelanceTech #DigitalTransformation #B2BTech`,
    instagram: `${shortTopic}—built with data, not guesswork. ⚡\n\n• 4–8 wk typical MVP sprints\n• Fast UX targeting LCP < 2.5s\n• End-to-end ERPs, Apps, AI, Cloud, SEO & E-Commerce\n\nFrom full builds to dedicated freelance expertise, CodesNStack scales with your roadmap.\n\nBook via the link in bio or visit codesnstack.com.\n\n#CodesNStack #WebDevelopment #MobileApps #OdooERP #AIAutomation #Shopify #WordPress #TechConsulting`,
    facebook: `Ready to upgrade how your business operates? Let's talk about **${shortTopic}**.\n\nPractical benchmarks that matter:\n✅ Shippable milestones every week (typical MVPs in 4–8 weeks)\n✅ Mobile-first speed & technical SEO baked in\n✅ Full-service & flexible freelance support across ERPs, Odoo, web & mobile apps, Shopify, WordPress, AI chatbots, cloud DevOps, APIs & QA\n\nVisit https://codesnstack.com to schedule your free consultation!\n\n#CodesNStack #SoftwareConsultation #BusinessGrowth #TechSolutions`,
  };
}

async function publishToFacebook(message) {
  const pageId = (process.env.FACEBOOK_PAGE_ID || '').trim();
  const token = (process.env.FACEBOOK_PAGE_ACCESS_TOKEN || process.env.META_SYSTEM_USER_TOKEN || '').trim();
  const version = (process.env.META_GRAPH_VERSION || 'v20.0').trim();
  if (!pageId || !token) return { status: 'skipped', reason: 'Missing FACEBOOK_PAGE_ID or META_SYSTEM_USER_TOKEN' };

  try {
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
    return { status: 'published', id: json.id };
  } catch (err) {
    return { status: 'failed', reason: err?.message || 'Network error' };
  }
}

async function publishToInstagram(caption) {
  const pageId = (process.env.FACEBOOK_PAGE_ID || '').trim();
  let igId = (process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID || '').trim();
  const token = (process.env.INSTAGRAM_ACCESS_TOKEN || process.env.FACEBOOK_PAGE_ACCESS_TOKEN || process.env.META_SYSTEM_USER_TOKEN || '').trim();
  const imageUrl = (process.env.SOCIAL_DEFAULT_IMAGE_URL || '').trim();
  const version = (process.env.META_GRAPH_VERSION || 'v20.0').trim();

  if (!token || !imageUrl) {
    return { status: 'skipped', reason: 'Missing META_SYSTEM_USER_TOKEN or public SOCIAL_DEFAULT_IMAGE_URL (required by Instagram API)' };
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
      return { status: 'failed', reason: created?.error?.message || `Media container HTTP ${createRes.status}` };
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
    if (!pubRes.ok) return { status: 'failed', reason: pub?.error?.message || `Publish HTTP ${pubRes.status}` };
    return { status: 'published', id: pub.id };
  } catch (err) {
    return { status: 'failed', reason: err?.message || 'Network error' };
  }
}

async function publishToLinkedIn(text) {
  const token = (process.env.LINKEDIN_ACCESS_TOKEN || '').trim();
  const orgUrn = (process.env.LINKEDIN_ORG_URN || '').trim();
  if (!token || !orgUrn) {
    return { status: 'skipped', reason: 'Missing LINKEDIN_ACCESS_TOKEN or LINKEDIN_ORG_URN' };
  }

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

const posts = await generateDailyPosts();
const shouldPublish = process.argv.includes('--publish') || process.env.SOCIAL_AUTO_PUBLISH === 'true';

const publishResults = shouldPublish
  ? {
      facebook: await publishToFacebook(posts.facebook),
      instagram: await publishToInstagram(posts.instagram),
      linkedin: await publishToLinkedIn(posts.linkedin),
    }
  : {
      facebook: { status: 'draft_only' },
      instagram: { status: 'draft_only' },
      linkedin: { status: 'draft_only' },
    };

const record = { date: today, ...posts, publishResults };
fs.mkdirSync(docsDir, { recursive: true });
fs.writeFileSync(jsonPath, JSON.stringify(record, null, 2), 'utf8');

const markdown = `# CodesNStack Daily Social Posts (${today})

_Theme:_ **${posts.theme}**  
_Generated by:_ \`${posts.provider}\`

## LinkedIn (${publishResults.linkedin.status})
${posts.linkedin}

## Instagram (${publishResults.instagram.status})
${posts.instagram}

## Facebook (${publishResults.facebook.status})
${posts.facebook}
`;

fs.writeFileSync(mdPath, markdown, 'utf8');

async function generatePlatformImage(platform, theme, outPath, fallbackPath) {
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
  const size = platform === 'instagram' ? '1024x1024' : '1536x1024';
  const prompt = [
    `Modern dark-mode SaaS promotional banner for CodesNStack ("SOFTWARE SERVICES") for ${platform.toUpperCase()}.`,
    `Theme: ${theme}.`,
    'Color palette: deep Obsidian Navy #060913 background, subtle Indigo #4F46E5 and Cyan #06B6D4 glowing accents, Emerald #10B981 highlight.',
    'Style: crisp executive B2B design, minimalist isometric 3D glass layers inspired by stacked code blocks, high contrast, generous negative space, no tiny unreadable text.',
  ].join(' ');

  if (openaiKey && process.env.SOCIAL_GENERATE_IMAGES !== 'false') {
    try {
      const res = await fetchWithTimeout(
        'https://api.openai.com/v1/images/generations',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1',
            prompt,
            size,
            n: 1,
          }),
        },
        45000
      );
      if (res.ok) {
        const json = await res.json();
        const b64 = json?.data?.[0]?.b64_json;
        if (b64) {
          fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
          return { generated: true, file: path.basename(outPath), source: 'openai' };
        }
        const imgUrl = json?.data?.[0]?.url;
        if (imgUrl) {
          const imgRes = await fetchWithTimeout(imgUrl, {}, 20000);
          if (imgRes.ok) {
            const arr = await imgRes.arrayBuffer();
            fs.writeFileSync(outPath, Buffer.from(arr));
            return { generated: true, file: path.basename(outPath), source: 'openai-url' };
          }
        }
      }
    } catch (err) {
      console.warn(`[social-daily] Image generation skipped for ${platform}:`, err?.message || err);
    }
  }

  if (fs.existsSync(fallbackPath)) {
    const fallbackOut = outPath.replace(/\.png$/i, '.jpg');
    fs.copyFileSync(fallbackPath, fallbackOut);
    return { generated: false, file: path.basename(fallbackOut), source: 'branded-fallback' };
  }
  return { generated: false, file: null, source: 'none' };
}

// Save platform-specific ready-to-post folders under social-media/<platform>/<YYYY-MM-DD>/
const mediaResults = {};
for (const platform of ['linkedin', 'instagram', 'facebook']) {
  const pDir = path.join(root, 'social-media', platform);
  const dateDir = path.join(pDir, today);
  fs.mkdirSync(dateDir, { recursive: true });

  const fallbackImg = path.join(pDir, `codesnstack-${platform}.jpg`);
  const generatedImgPath = path.join(dateDir, `codesnstack-${platform}-${today}.png`);
  const imgInfo = await generatePlatformImage(platform, posts.theme, generatedImgPath, fallbackImg);
  mediaResults[platform] = imgInfo;

  const relImagePath = imgInfo.file
    ? `social-media/${platform}/${today}/${imgInfo.file}`
    : `social-media/${platform}/codesnstack-${platform}.jpg`;

  const dataPointsBlock = Array.isArray(posts.keyDataPoints) && posts.keyDataPoints.length
    ? `\n### Key Data Points / Graphic Overlay Ideas\n${posts.keyDataPoints.map((d) => `- ${d}`).join('\n')}\n`
    : '';

  const content = `# CodesNStack ${platform.toUpperCase()} Post (${today} · ${slot.toUpperCase()})

_Theme:_ **${posts.theme}**  
_Pillar:_ ${posts.pillar || targetPillar}  
_Status:_ \`${publishResults[platform].status}\`  
_Image:_ \`${relImagePath}\` (${imgInfo.source})

---

${posts[platform]}
${dataPointsBlock}
### Full Services Covered by CodesNStack
${FULL_SERVICES_CATALOG.map((s) => `- ${s}`).join('\n')}
`;
  fs.writeFileSync(path.join(dateDir, 'post.md'), content, 'utf8');
  fs.writeFileSync(
    path.join(dateDir, 'post.json'),
    JSON.stringify(
      {
        date: today,
        slot,
        platform,
        pillar: posts.pillar || targetPillar,
        theme: posts.theme,
        keyDataPoints: posts.keyDataPoints || [],
        servicesCatalog: FULL_SERVICES_CATALOG,
        provider: posts.provider,
        status: publishResults[platform].status,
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

// Optional: Send daily social posts summary & image links to Admin WhatsApp
const waToken = (process.env.WHATSAPP_ACCESS_TOKEN || process.env.META_SYSTEM_USER_TOKEN || '').trim();
const waPhoneId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
const waAdmin = (process.env.WHATSAPP_ADMIN_NUMBER || '96874198879').replace(/[^\d]/g, '');
const waVersion = (process.env.META_GRAPH_VERSION || 'v20.0').trim();

if (waToken && waPhoneId && waAdmin) {
  const waText = [
    `CodesNStack Daily Social Kit (${today})`,
    `Theme: ${posts.theme}`,
    '',
    `LinkedIn (${publishResults.linkedin.status}):`,
    posts.linkedin.slice(0, 260),
    '',
    `Instagram (${publishResults.instagram.status}):`,
    posts.instagram.slice(0, 240),
    '',
    `Facebook (${publishResults.facebook.status}):`,
    posts.facebook.slice(0, 240),
    '',
    'Manual download folder:',
    `https://github.com/Taha-0697/CodesNStack-Website/tree/main/social-media`,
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
    console.log(`WhatsApp social kit notification: HTTP ${waRes.status}`);
  } catch (err) {
    console.warn('WhatsApp social kit notification skipped:', err?.message || err);
  }
}

console.log(`Saved daily social posts to docs/social-daily-posts.md and social-media/<platform>/${today}/ (provider: ${posts.provider})`);
console.log('Media results:', JSON.stringify(mediaResults));
console.log('Publish status:', JSON.stringify(publishResults));

import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { withCodesNStackAiPersona } from '../lib/ai-marketing-persona.mjs';
import {
  renderBrandedSocialPng,
  closeBrandMediaBrowser,
} from '../lib/brand-media.mjs';

const root = process.cwd();
const outBaseDir = path.join(root, 'google-posts');
const docsDir = path.join(root, 'docs');
const now = new Date();
const today = now.toISOString().slice(0, 10);
const slot = now.getUTCHours() < 12 ? 'am' : 'pm';
const runKey = `${now.toISOString().replace(/[-:.]/g, '')}-${(process.env.GITHUB_RUN_ID || process.pid)}`;

const GBP_SERVICES = [
  {
    name: 'Custom Web & .NET ERP Development',
    url: 'https://codesnstack.com/services/custom-web-erp',
    pillar: 'Custom ERP Systems for GCC & Global Enterprises',
  },
  {
    name: 'Odoo Enterprise Implementation & Customization',
    url: 'https://codesnstack.com/services/odoo-enterprise',
    pillar: 'Odoo ERP Modules, Accounting & Inventory Automation',
  },
  {
    name: 'AI Integrations, Chatbots & n8n Automation',
    url: 'https://codesnstack.com/services/ai-integrations',
    pillar: 'AI Agents, RAG Chatbots & WhatsApp Workflow Automation',
  },
  {
    name: 'Custom Mobile Apps (iOS, Android & Flutter)',
    url: 'https://codesnstack.com/services/mobile-apps',
    pillar: 'High-Retention Mobile App Engineering',
  },
  {
    name: 'Shopify, WordPress & WooCommerce E-Commerce',
    url: 'https://codesnstack.com/services/shopify-wordpress-ecommerce',
    pillar: 'Conversion-Focused E-Commerce & ERP Inventory Sync',
  },
  {
    name: 'Technical SEO & Core Web Vitals Optimization',
    url: 'https://codesnstack.com/services/seo-performance',
    pillar: 'Technical SEO, Schema Markup & Google Indexing',
  },
  {
    name: 'Cloud Architecture & 24/7 DevOps Operations',
    url: 'https://codesnstack.com/services/cloud-devops',
    pillar: 'Zero-Downtime Cloud Infrastructure & Server Care',
  },
  {
    name: 'UI/UX Design & Figma Design Systems',
    url: 'https://codesnstack.com/services/ui-ux-design',
    pillar: 'Bilingual LTR/RTL Product Design Systems',
  },
  {
    name: 'Automated Playwright QA & OWASP Security Audits',
    url: 'https://codesnstack.com/services/qa-security-audits',
    pillar: 'Automated Testing & Defense-in-Depth Security',
  },
];

const dayIndex = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 86400000);
const service = GBP_SERVICES[(dayIndex * 2 + (slot === 'pm' ? 1 : 0)) % GBP_SERVICES.length];

const PROMPT = withCodesNStackAiPersona(
  `Write a Google Business Profile (GBP) marketing update post for CodesNStack (HQ: Muscat, Oman — serving Oman, Pakistan, UAE, UK, USA, Germany & Malaysia).
Featured Service: ${service.name}
Landing Page URL: ${service.url}
Return STRICT JSON (no markdown fences):
{
  "headline": "Short crisp title (max 8 words)",
  "summary": "120-190 word plain-text Google Business Profile post (no markdown asterisks, no raw phone numbers). Highlight how businesses use this service to cut manual work, ship faster, and scale reliably. Include keywords naturally and end with a clear CTA.",
  "keyPoints": ["3 short grounded engineering outcomes"],
  "ctaLabel": "LEARN_MORE"
}`,
  'website-seo'
);

async function fetchJson(url, init = {}, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

function parseAiJson(raw) {
  try {
    const cleaned = String(raw || '').replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : cleaned);
    if (parsed?.headline && parsed?.summary) return parsed;
  } catch {
    // fallback
  }
  return null;
}

async function generatePost() {
  const providers = [
    {
      name: 'openai',
      key: (process.env.OPENAI_API_KEY || '').trim(),
      url: 'https://api.openai.com/v1/chat/completions',
      model: process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini',
    },
    {
      name: 'nvidia',
      key: (process.env.NVIDIA_API_KEY || process.env.NVDIA_API_KEY || '').trim(),
      url: 'https://integrate.api.nvidia.com/v1/chat/completions',
      model: process.env.NVIDIA_CHAT_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b',
    },
    {
      name: 'openrouter',
      key: (process.env.OPENROUTER_API_KEY || '').trim(),
      url: 'https://openrouter.ai/api/v1/chat/completions',
      model: process.env.OPENROUTER_CHAT_MODEL || 'openai/gpt-4o-mini',
    },
  ];

  for (const p of providers) {
    if (!p.key) continue;
    try {
      const r = await fetchJson(p.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${p.key}` },
        body: JSON.stringify({
          model: p.model,
          messages: [{ role: 'user', content: PROMPT }],
          temperature: 0.75,
          max_tokens: 550,
        }),
      });
      if (r.ok) {
        const parsed = parseAiJson(r.data?.choices?.[0]?.message?.content);
        if (parsed) return { provider: p.name, ...parsed };
      }
    } catch {
      // try next provider
    }
  }

  return {
    provider: 'template-rotated',
    headline: service.name,
    summary: `Looking to modernize operations with ${service.name}? CodesNStack partners with growing teams from our headquarters in Muscat, Oman and across Pakistan, UAE, UK, USA, Germany, and Malaysia to build fast, secure, scalable software systems. From architecture discovery to automated testing and cloud deployment, we deliver measurable business outcomes without vendor lock-in. Visit ${service.url} to explore our approach and book a technical consultation.`,
    keyPoints: [
      'Senior architecture & clean scalable delivery',
      'Automated QA, security hardening & fast performance',
      'Direct support from Muscat HQ & global engineers',
    ],
    ctaLabel: 'LEARN_MORE',
  };
}

async function publishToGoogleBusinessProfile(post, imageUrl) {
  const token = (process.env.GOOGLE_GBP_ACCESS_TOKEN || '').trim();
  const accountId = (process.env.GOOGLE_GBP_ACCOUNT_ID || '').trim();
  const locationId = (process.env.GOOGLE_GBP_LOCATION_ID || '').trim();
  if (!token || !accountId || !locationId) {
    return {
      status: 'draft_ready',
      reason: 'Set GOOGLE_GBP_ACCESS_TOKEN, GOOGLE_GBP_ACCOUNT_ID, and GOOGLE_GBP_LOCATION_ID secrets to auto-publish to Google Business Profile.',
    };
  }

  const endpoint = `https://mybusiness.googleapis.com/v4/accounts/${encodeURIComponent(accountId)}/locations/${encodeURIComponent(locationId)}/localPosts`;
  const payload = {
    languageCode: 'en',
    summary: String(post.summary || '').slice(0, 1450),
    callToAction: { actionType: 'LEARN_MORE', url: service.url },
    topicType: 'STANDARD',
  };
  if (imageUrl) {
    payload.media = [{ mediaFormat: 'PHOTO', sourceUrl: imageUrl }];
  }

  const res = await fetchJson(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    return { status: 'failed', reason: res.data?.error?.message || `HTTP ${res.status}` };
  }
  return { status: 'published', name: res.data?.name || 'ok' };
}

const post = await generatePost();
const dateDir = path.join(outBaseDir, today);
fs.mkdirSync(dateDir, { recursive: true });
fs.mkdirSync(docsDir, { recursive: true });

const imgFile = `codesnstack-gbp-${runKey}.png`;
const imgPath = path.join(dateDir, imgFile);
let mediaInfo = { generated: false, file: null, source: 'none' };
try {
  mediaInfo = await renderBrandedSocialPng({
    platform: 'facebook',
    theme: post.headline,
    pillar: service.pillar,
    pitchTag: 'GOOGLE BUSINESS UPDATE',
    ctaLabel: 'Explore Service',
    highlightMetric: 'GLOBAL HQ',
    highlightLabel: 'OM • UAE • UK • US',
    badgeLabel: 'CODESNSTACK • GOOGLE',
    keyDataPoints: post.keyPoints || [],
    date: today,
    outPath: imgPath,
  });
} finally {
  await closeBrandMediaBrowser();
}

const repo = (process.env.GITHUB_REPOSITORY || 'Taha-0697/CodesNStack-Website').trim();
const publicImgUrl = mediaInfo.generated
  ? `https://raw.githubusercontent.com/${repo}/main/google-posts/${today}/${imgFile}`
  : '';

const publishResult = await publishToGoogleBusinessProfile(post, publicImgUrl);

const record = {
  date: today,
  slot,
  runKey,
  service: service.name,
  serviceUrl: service.url,
  provider: post.provider,
  headline: post.headline,
  summary: post.summary,
  keyPoints: post.keyPoints || [],
  image: mediaInfo.generated ? `google-posts/${today}/${imgFile}` : null,
  imageUrl: publicImgUrl || null,
  publishResult,
};

const mdContent = `# CodesNStack Google Business Profile Post (${today} · ${slot.toUpperCase()} UTC)

**Service:** ${service.name}  
**Target URL:** ${service.url}  
**Status:** \`${publishResult.status}\` | **Provider:** \`${post.provider}\`  
**Image:** ${record.image || 'none'}

---

## ${post.headline}

${post.summary}

**Key Points:**
${(post.keyPoints || []).map((p) => `- ${p}`).join('\n')}
`;

fs.writeFileSync(path.join(dateDir, 'post.json'), JSON.stringify(record, null, 2), 'utf8');
fs.writeFileSync(path.join(dateDir, 'post.md'), mdContent, 'utf8');
fs.writeFileSync(path.join(docsDir, 'google-gbp-latest.json'), JSON.stringify(record, null, 2), 'utf8');
fs.writeFileSync(path.join(docsDir, 'google-gbp-latest.md'), mdContent, 'utf8');

console.log(`[google-posts-ai] Done! service="${service.name}" | provider=${post.provider} | status=${publishResult.status}`);

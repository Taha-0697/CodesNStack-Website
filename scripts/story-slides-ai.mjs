import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const archiveDir = path.join(root, 'docs', 'story-slides');
const now = new Date();
const today = now.toISOString().slice(0, 10);
const slot = now.getUTCHours() < 12 ? 'am' : 'pm';
const slideId = `ai-trend-${today}-${slot}`;

const TECH_TOPICS = [
  'Agentic AI & Multi-Step LLM Workflow Automation for Businesses',
  'Next.js, React 19 & Edge Rendering for Ultra-Fast Web Apps',
  'Odoo ERP + AI Copilots: Smarter Inventory, Finance & CRM Automation',
  'Cross-Platform Flutter & Native iOS/Android Apps with Offline Sync',
  'Zero-Trust App Security, RBAC, OWASP Audits & Encrypted Cloud APIs',
  'RAG (Retrieval-Augmented Generation) for Private Company Knowledge Search',
  'Composable E-Commerce: Headless Shopify & High-Converting WooCommerce',
  'Cloud-Native DevOps, Serverless Scaling & FinOps Cost Optimization',
  'Real-Time Dashboards, Live WebSockets & Event-Driven SaaS Platforms',
  'n8n Business Automation: Connecting WhatsApp, CRM, Email & Billing',
  'Automated QA & Playwright E2E Testing for Zero-Downtime Releases',
  'PostgreSQL Tuning, Vector Search & Hybrid AI Databases',
];

const ACCENTS = [
  'from-cyan-500/25 via-blue-500/15 to-indigo-500/25 border-cyan-400/35',
  'from-emerald-500/25 via-teal-500/15 to-cyan-500/25 border-emerald-400/35',
  'from-pink-500/25 via-purple-500/15 to-indigo-500/25 border-pink-400/35',
  'from-amber-500/25 via-orange-500/15 to-rose-500/25 border-amber-400/35',
];

const ICON_KEYS = ['globe', 'smartphone', 'sparkles', 'cpu', 'shield', 'layers'];

const dayOfYear = Math.floor(
  (Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) -
    Date.UTC(now.getUTCFullYear(), 0, 0)) /
    86400000
);
const idx = (dayOfYear * 2 + (slot === 'pm' ? 1 : 0)) % TECH_TOPICS.length;
const targetTopic = TECH_TOPICS[idx];
const chosenAccent = ACCENTS[idx % ACCENTS.length];
const chosenIcon = ICON_KEYS[idx % ICON_KEYS.length];

async function fetchWithTimeout(url, init, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchExistingTitles() {
  try {
    const res = await fetchWithTimeout('https://codesnstack.com/api/b2b/story-slides', {}, 8000);
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];
    return data.map((s) => String(s?.title?.en || '').trim()).filter(Boolean).slice(0, 12);
  } catch {
    return [];
  }
}

const existingTitles = await fetchExistingTitles();
const avoidText = existingTitles.length
  ? `\nDO NOT repeat or closely paraphrase these existing slide titles:\n- ${existingTitles.join('\n- ')}\n`
  : '';

const PROMPT = `You are a Principal Solutions Architect creating a bilingual (English + Arabic) hero explainer slide for CodesNStack (https://codesnstack.com).
Services: SaaS, Custom & Odoo ERPs, React/Next.js/.NET Core/Laravel Web Apps, Android/iOS/Flutter Apps, WordPress, Shopify, AI Chatbots/LLMs, Cloud/DevOps, Automation & QA.

TODAY'S DATE & SLOT: ${today} (${slot.toUpperCase()} UTC)
TREND TOPIC: ${targetTopic}
${avoidText}
Return STRICT JSON (no markdown fences) matching this exact shape:
{
  "badge": { "en": "AI Trend • Short Label", "ar": "تقنية حديثة • عنوان قصير" },
  "title": { "en": "Punchy headline (max 9 words)", "ar": "عنوان جذاب ومختصر" },
  "summary": { "en": "1 crisp business-outcome sentence (max 22 words)", "ar": "جملة عربية واحدة واضحة عن القيمة التجارية" },
  "impact": { "en": "Short measurable outcome framing", "ar": "أثر عملي مختصر" },
  "steps": [
    { "step": "1", "label": { "en": "Short step", "ar": "خطوة" }, "detail": { "en": "Brief detail", "ar": "تفصيل مختصر" } },
    { "step": "2", "label": { "en": "Short step", "ar": "خطوة" }, "detail": { "en": "Brief detail", "ar": "تفصيل مختصر" } },
    { "step": "3", "label": { "en": "Short step", "ar": "خطوة" }, "detail": { "en": "Brief detail", "ar": "تفصيل مختصر" } },
    { "step": "4", "label": { "en": "Short step", "ar": "خطوة" }, "detail": { "en": "Brief detail", "ar": "تفصيل مختصر" } }
  ]
}`;

function parseSlideJson(raw) {
  const cleaned = String(raw || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  const parsed = JSON.parse(cleaned);
  if (parsed?.title?.en && parsed?.summary?.en && Array.isArray(parsed?.steps) && parsed.steps.length >= 2) {
    return parsed;
  }
  return null;
}

async function generateSlide() {
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
  const openrouterKey = (process.env.OPENROUTER_API_KEY || '').trim();
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();

  if (openaiKey) {
    try {
      const res = await fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
        body: JSON.stringify({
          model: process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini',
          messages: [{ role: 'user', content: PROMPT }],
          temperature: 0.8,
          max_tokens: 900,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const parsed = parseSlideJson(json?.choices?.[0]?.message?.content);
        if (parsed) return { provider: 'openai', ...parsed };
      }
    } catch {
      // Fall through
    }
  }

  if (openrouterKey) {
    try {
      const res = await fetchWithTimeout('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openrouterKey}` },
        body: JSON.stringify({
          model: process.env.OPENROUTER_CHAT_MODEL || 'openai/gpt-4o-mini',
          messages: [{ role: 'user', content: PROMPT }],
          temperature: 0.8,
          max_tokens: 900,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const parsed = parseSlideJson(json?.choices?.[0]?.message?.content);
        if (parsed) return { provider: 'openrouter', ...parsed };
      }
    } catch {
      // Fall through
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
          contents: [{ role: 'user', parts: [{ text: PROMPT }] }],
          generationConfig: { temperature: 0.8, maxOutputTokens: 900 },
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const parsed = parseSlideJson(json?.candidates?.[0]?.content?.parts?.[0]?.text);
        if (parsed) return { provider: 'gemini', ...parsed };
      }
    } catch {
      // Fall through
    }
  }

  const shortTitle = targetTopic.split(':')[0].trim();
  return {
    provider: 'rotated-fallback',
    badge: { en: `AI Trend • ${today}`, ar: `تقنية حديثة • ${today}` },
    title: { en: shortTitle, ar: 'أحدث تقنيات البرمجيات لنمو أعمالك' },
    summary: {
      en: 'CodesNStack turns emerging software architectures into reliable, revenue-ready products for modern teams.',
      ar: 'تحوّل CodesNStack أحدث تقنيات البرمجيات إلى حلول رقمية موثوقة وجاهزة للنمو.',
    },
    impact: {
      en: 'Faster releases, cleaner UX & lower manual overhead.',
      ar: 'إطلاق أسرع وتجربة مستخدم أفضل وكفاءة تشغيلية أعلى.',
    },
    steps: [
      { step: '1', label: { en: 'Audit', ar: 'التقييم' }, detail: { en: 'Goals & stack', ar: 'الأهداف والبنية' } },
      { step: '2', label: { en: 'Architect', ar: 'التصميم' }, detail: { en: 'Scalable plan', ar: 'خطة قابلة للتوسع' } },
      { step: '3', label: { en: 'Build', ar: 'التنفيذ' }, detail: { en: 'Weekly demos', ar: 'عروض أسبوعية' } },
      { step: '4', label: { en: 'Scale', ar: 'التوسع' }, detail: { en: 'Monitor & grow', ar: 'مراقبة وتطوير' } },
    ],
  };
}

const generated = await generateSlide();
const slideRecord = {
  id: slideId,
  iconKey: chosenIcon,
  accent: chosenAccent,
  badgeEn: String(generated.badge?.en || `AI Trend • ${today}`),
  badgeAr: String(generated.badge?.ar || `تقنية حديثة • ${today}`),
  titleEn: String(generated.title?.en || targetTopic),
  titleAr: String(generated.title?.ar || 'أحدث تقنيات البرمجيات'),
  summaryEn: String(generated.summary?.en || ''),
  summaryAr: String(generated.summary?.ar || ''),
  stepsJson: JSON.stringify(generated.steps.slice(0, 4)),
  impactEn: String(generated.impact?.en || ''),
  impactAr: String(generated.impact?.ar || ''),
  displayOrder: 10,
  isActive: true,
};

// 1. Archive JSON in repository
fs.mkdirSync(archiveDir, { recursive: true });
const archivePath = path.join(archiveDir, `${slideId}.json`);
fs.writeFileSync(
  archivePath,
  JSON.stringify({ date: today, slot, topic: targetTopic, provider: generated.provider, ...slideRecord }, null, 2),
  'utf8'
);
fs.writeFileSync(
  path.join(archiveDir, 'latest.json'),
  JSON.stringify({ date: today, slot, topic: targetTopic, provider: generated.provider, ...slideRecord }, null, 2),
  'utf8'
);

// 2. Upsert into Neon PostgreSQL when DATABASE_URL is available
let dbStatus = 'skipped (no DATABASE_URL)';
if ((process.env.DATABASE_URL || '').trim()) {
  try {
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();
    try {
      await prisma.storySlide.upsert({
        where: { id: slideId },
        update: slideRecord,
        create: slideRecord,
      });

      // Keep only the 3 newest AI trend slides active so the Hero Reel stays crisp
      const aiSlides = await prisma.storySlide.findMany({
        where: { id: { startsWith: 'ai-trend-' }, isActive: true },
        orderBy: { createdAt: 'desc' },
        select: { id: true },
      });
      const toArchive = aiSlides.slice(3).map((s) => s.id);
      if (toArchive.length) {
        await prisma.storySlide.updateMany({
          where: { id: { in: toArchive } },
          data: { isActive: false },
        });
      }
      dbStatus = `synced to Neon DB (${toArchive.length} older AI slides archived)`;
    } finally {
      await prisma.$disconnect();
    }
  } catch (err) {
    console.warn('[story-slides-ai] Neon DB upsert warning:', err?.message || err);
    dbStatus = `db-error: ${err?.message || err}`;
  }
}

console.log(`Generated Hero Story Slide ${slideId} (provider: ${generated.provider}) | DB: ${dbStatus}`);

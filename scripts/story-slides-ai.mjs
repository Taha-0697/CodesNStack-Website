import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { withCodesNStackAiPersona } from '../lib/ai-marketing-persona.mjs';

const root = process.cwd();
const archiveDir = path.join(root, 'docs', 'story-slides');
const now = new Date();
const today = now.toISOString().slice(0, 10);
const slot = now.getUTCHours() < 12 ? 'am' : 'pm';
const runTimestamp = now.toISOString().replace(/[-:.]/g, '');
const runId = (process.env.GITHUB_RUN_ID || `${process.pid}`).replace(/[^a-zA-Z0-9-]/g, '');
const runIdPrefix = `ai-trend-${runTimestamp}-${runId}`;
const SLIDES_PER_RUN = 3;
const runOffset = Array.from(`${runTimestamp}-${runId}`).reduce(
  (sum, character) => sum + character.charCodeAt(0),
  0
);

const TECH_TOPICS = [
  { name: 'Agentic AI & Multi-Step LLM Workflow Automation for Businesses', badgeEn: 'Agentic AI Workflows', badgeAr: 'سير عمل الذكاء الاصطناعي' },
  { name: 'Next.js, React 19 & Edge Rendering for Ultra-Fast Web Apps', badgeEn: 'Next.js & Edge Rendering', badgeAr: 'Next.js والعرض الطرفي' },
  { name: 'Odoo ERP + AI Copilots: Smarter Inventory, Finance & CRM Automation', badgeEn: 'Odoo ERP + AI Copilots', badgeAr: 'Odoo ERP ومساعدو الذكاء الاصطناعي' },
  { name: 'Cross-Platform Flutter & Native iOS/Android Apps with Offline Sync', badgeEn: 'Flutter & Native Mobile Apps', badgeAr: 'Flutter وتطبيقات الجوال الأصلية' },
  { name: 'Zero-Trust App Security, RBAC, OWASP Audits & Encrypted Cloud APIs', badgeEn: 'Zero-Trust App Security', badgeAr: 'أمان التطبيقات دون ثقة' },
  { name: 'RAG (Retrieval-Augmented Generation) for Private Company Knowledge Search', badgeEn: 'RAG Knowledge Search', badgeAr: 'البحث المعرفي عبر RAG' },
  { name: 'Composable E-Commerce: Headless Shopify & High-Converting WooCommerce', badgeEn: 'Composable E-Commerce', badgeAr: 'التجارة الإلكترونية المركبة' },
  { name: 'Cloud-Native DevOps, Serverless Scaling & FinOps Cost Optimization', badgeEn: 'Cloud DevOps & FinOps', badgeAr: 'DevOps سحابي وFinOps' },
  { name: 'Real-Time Dashboards, Live WebSockets & Event-Driven SaaS Platforms', badgeEn: 'Real-Time SaaS Platforms', badgeAr: 'منصات SaaS الفورية' },
  { name: 'n8n Business Automation: Connecting WhatsApp, CRM, Email & Billing', badgeEn: 'n8n Business Automation', badgeAr: 'أتمتة الأعمال عبر n8n' },
  { name: 'Automated QA & Playwright E2E Testing for Zero-Downtime Releases', badgeEn: 'Playwright QA Automation', badgeAr: 'أتمتة ضمان الجودة عبر Playwright' },
  { name: 'PostgreSQL Tuning, Vector Search & Hybrid AI Databases', badgeEn: 'PostgreSQL & Vector Search', badgeAr: 'PostgreSQL والبحث المتجهي' },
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
async function fetchWithTimeout(url, init, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function buildPrompt(targetTopic, slideNumber, avoidText) {
  return withCodesNStackAiPersona(`You are a Principal Solutions Architect creating a bilingual (English + Arabic) hero explainer slide for CodesNStack (https://codesnstack.com).
Services: SaaS, Custom & Odoo ERPs, React/Next.js/.NET Core/Laravel Web Apps, Android/iOS/Flutter Apps, WordPress, Shopify, AI Chatbots/LLMs, Cloud/DevOps, Automation & QA.

TODAY'S DATE & SLOT: ${today} (${slot.toUpperCase()} UTC), slide ${slideNumber} of ${SLIDES_PER_RUN}
TREND TOPIC: ${targetTopic}
${avoidText}
Return STRICT JSON (no markdown fences) matching this exact shape:
{
  "badge": { "en": "Short topic name only; never include a date, time, timestamp, slot, or slide number", "ar": "اسم موضوع قصير فقط دون تاريخ أو وقت أو رقم" },
  "title": { "en": "Punchy headline (max 9 words)", "ar": "عنوان جذاب ومختصر" },
  "summary": { "en": "1 crisp business-outcome sentence (max 22 words)", "ar": "جملة عربية واحدة واضحة عن القيمة التجارية" },
  "impact": { "en": "Short measurable outcome framing", "ar": "أثر عملي مختصر" },
  "steps": [
    { "step": "1", "label": { "en": "Short step", "ar": "خطوة" }, "detail": { "en": "Brief detail", "ar": "تفصيل مختصر" } },
    { "step": "2", "label": { "en": "Short step", "ar": "خطوة" }, "detail": { "en": "Brief detail", "ar": "تفصيل مختصر" } },
    { "step": "3", "label": { "en": "Short step", "ar": "خطوة" }, "detail": { "en": "Brief detail", "ar": "تفصيل مختصر" } },
    { "step": "4", "label": { "en": "Short step", "ar": "خطوة" }, "detail": { "en": "Brief detail", "ar": "تفصيل مختصر" } }
  ]
}`, 'website-story-slides');
}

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

async function generateSlide(targetTopic, slideNumber, avoidText) {
  const prompt = buildPrompt(targetTopic, slideNumber, avoidText);
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
  const nvidiaKey = (
    process.env.NVIDIA_API_KEY ||
    process.env.NVDIA_API_KEY ||
    process.env.OPENCODE_API_KEY_NVDIA ||
    ''
  ).trim();
  const openrouterKey = (process.env.OPENROUTER_API_KEY || '').trim();
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();

  if (openaiKey) {
    try {
      const res = await fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
        body: JSON.stringify({
          model: process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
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

  if (nvidiaKey) {
    try {
      const res = await fetchWithTimeout('https://integrate.api.nvidia.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${nvidiaKey}` },
        body: JSON.stringify({
          model: process.env.NVIDIA_CHAT_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.8,
          max_tokens: 900,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const parsed = parseSlideJson(json?.choices?.[0]?.message?.content);
        if (parsed) return { provider: 'nvidia', ...parsed };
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
          messages: [{ role: 'user', content: prompt }],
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
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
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
    badge: { en: targetTopic, ar: 'موضوع تقني' },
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

if (!(process.env.DATABASE_URL || '').trim()) {
  throw new Error('DATABASE_URL is required to add generated story slides to Neon DB.');
}

const { PrismaClient } = await import('@prisma/client');
const prisma = new PrismaClient();
try {
  const [recentSlides, highestOrder] = await Promise.all([
    prisma.storySlide.findMany({
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: { titleEn: true },
    }),
    prisma.storySlide.aggregate({ _max: { displayOrder: true } }),
  ]);
  const existingTitles = recentSlides.map((slide) => String(slide.titleEn || '').trim()).filter(Boolean);
  const firstDisplayOrder = (highestOrder._max.displayOrder ?? 0) + 1;
  const generatedSlides = [];

  for (let slideNumber = 0; slideNumber < SLIDES_PER_RUN; slideNumber += 1) {
    const topicIndex = (dayOfYear * SLIDES_PER_RUN + (slot === 'pm' ? 1 : 0) + runOffset + slideNumber) % TECH_TOPICS.length;
    const topic = TECH_TOPICS[topicIndex];
    const targetTopic = topic.name;
    const avoidText = existingTitles.length
      ? `\nDO NOT repeat or closely paraphrase these existing slide titles:\n- ${existingTitles.join('\n- ')}\n`
      : '';
    const generated = await generateSlide(targetTopic, slideNumber + 1, avoidText);
    const topicSlug = targetTopic.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
    const id = `${runIdPrefix}-${topicSlug}`;
    const slideRecord = {
      id,
      iconKey: ICON_KEYS[topicIndex % ICON_KEYS.length],
      accent: ACCENTS[topicIndex % ACCENTS.length],
      badgeEn: topic.badgeEn,
      badgeAr: topic.badgeAr,
      titleEn: String(generated.title?.en || targetTopic),
      titleAr: String(generated.title?.ar || 'أحدث تقنيات البرمجيات'),
      summaryEn: String(generated.summary?.en || ''),
      summaryAr: String(generated.summary?.ar || ''),
      stepsJson: JSON.stringify(generated.steps.slice(0, 4)),
      impactEn: String(generated.impact?.en || ''),
      impactAr: String(generated.impact?.ar || ''),
      displayOrder: firstDisplayOrder + slideNumber,
      isActive: true,
    };
    const archive = { date: today, timestamp: runTimestamp, slot, topic: targetTopic, provider: generated.provider, ...slideRecord };
    generatedSlides.push({ ...archive, slideRecord });
    existingTitles.push(slideRecord.titleEn);
  }

  fs.mkdirSync(archiveDir, { recursive: true });
  for (const slide of generatedSlides) {
    fs.writeFileSync(
      path.join(archiveDir, `${slide.id}.json`),
      JSON.stringify(slide, null, 2),
      'utf8'
    );
  }
  fs.writeFileSync(
    path.join(archiveDir, 'latest.json'),
    JSON.stringify(generatedSlides, null, 2),
    'utf8'
  );

  await prisma.$transaction(
    generatedSlides.map(({ slideRecord }) => prisma.storySlide.create({ data: slideRecord }))
  );
  console.log(`Added ${generatedSlides.length} Hero Story Slides to Neon DB without modifying existing records.`);
} finally {
  await prisma.$disconnect();
}

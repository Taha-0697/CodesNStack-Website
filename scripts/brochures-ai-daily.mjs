import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { withCodesNStackAiPersona } from '../lib/ai-marketing-persona.mjs';
import { renderHtmlPdf, closeBrandMediaBrowser, escapeHtml } from '../lib/brand-media.mjs';

const root = process.cwd();
const docsDir = path.join(root, 'docs');
const brochuresDir = path.join(docsDir, 'brochures');
const now = new Date();
const today = now.toISOString().slice(0, 10);
const year = now.getUTCFullYear();

const ACCENTS = [
  'from-blue-600/15 via-indigo-500/10 to-cyan-500/15 border-blue-400/30',
  'from-emerald-500/15 via-teal-500/10 to-cyan-500/15 border-emerald-400/30',
  'from-violet-500/15 via-purple-500/10 to-indigo-500/15 border-violet-400/30',
  'from-amber-500/15 via-orange-500/10 to-rose-500/15 border-amber-400/30',
];
const ICON_KEYS = ['layers', 'smartphone', 'bot', 'globe', 'shield', 'database', 'code'];

const BROCHURE_THEMES = [
  'Custom ERP & Multi-Branch Operations Modernization',
  'Odoo ERP Implementation, Localization & AI Copilots',
  'High-Converting Next.js, React & Laravel Web Apps',
  'Android (Kotlin), iOS (Swift) & Flutter Mobile Apps',
  'AI Chatbots, LLM Agents & n8n Workflow Automation',
  'WordPress, Shopify & WooCommerce Growth Acceleration',
  'Cloud Architecture, DevOps, CI/CD & Server Security',
  'SaaS MVP Builds, UI/UX Redesigns & Dedicated Engineering',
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

function parseJson(raw) {
  try {
    const cleaned = String(raw || '')
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : cleaned);
    if (Array.isArray(parsed?.brochures) && parsed.brochures.length === 4) {
      return parsed.brochures;
    }
    return null;
  } catch {
    return null;
  }
}

async function generateFourBrochures(existingTitles) {
  const dayOfYear = Math.floor(
    (Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) -
      Date.UTC(now.getUTCFullYear(), 0, 0)) /
      86400000
  );
  const picked = [0, 1, 2, 3].map(
    (i) => BROCHURE_THEMES[(dayOfYear + i) % BROCHURE_THEMES.length]
  );

  const avoid = existingTitles.length
    ? `\nDo NOT repeat these existing brochure titles:\n- ${existingTitles.slice(0, 16).join('\n- ')}\n`
    : '';

  const prompt = withCodesNStackAiPersona(
    `Create 4 brand-new bilingual (English + Arabic) Digital Consultation Brochure & Service Flyer cards for CodesNStack (https://codesnstack.com).
Date: ${today}
Focus themes (one per card):
1. ${picked[0]}
2. ${picked[1]}
3. ${picked[2]}
4. ${picked[3]}
${avoid}
Return STRICT JSON (no markdown fences) with this exact shape:
{
  "brochures": [
    {
      "iconKey": "layers | smartphone | bot | globe | shield | database | code",
      "category": "short slug",
      "eyebrow": { "en": "Short uppercase category tagline", "ar": "سطر تعريفي مختصر" },
      "badge": { "en": "Brochure 01", "ar": "كتيب ٠١" },
      "title": { "en": "Max 7 words", "ar": "عنوان عربي مختصر" },
      "subtitle": { "en": "Max 10 words value prop", "ar": "جملة قيمة عربية قصيرة" },
      "points": {
        "en": ["Bullet 1", "Bullet 2", "Bullet 3"],
        "ar": ["نقطة ١", "نقطة ٢", "نقطة ٣"]
      },
      "highlights": {
        "en": ["Benefit 1", "Benefit 2", "Benefit 3", "Benefit 4"],
        "ar": ["ميزة ١", "ميزة ٢", "ميزة ٣", "ميزة ٤"]
      },
      "roadmap": [
        { "n": "01", "title": { "en": "Step 1", "ar": "خطوة ١" }, "detail": { "en": "Brief detail", "ar": "تفصيل" } },
        { "n": "02", "title": { "en": "Step 2", "ar": "خطوة ٢" }, "detail": { "en": "Brief detail", "ar": "تفصيل" } },
        { "n": "03", "title": { "en": "Step 3", "ar": "خطوة ٣" }, "detail": { "en": "Brief detail", "ar": "تفصيل" } }
      ],
      "tags": ["Tech 1", "Tech 2", "Tech 3", "Tech 4", "Tech 5", "Tech 6"]
    }
  ]
}`,
    'website-story-slides'
  );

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
          temperature: 0.75,
          max_tokens: 1400,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const items = parseJson(json?.choices?.[0]?.message?.content);
        if (items) return { provider: 'openai', items };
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
          temperature: 0.7,
          max_tokens: 1500,
          response_format: { type: 'json_object' },
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const items = parseJson(json?.choices?.[0]?.message?.content);
        if (items) return { provider: 'nvidia', items };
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
          temperature: 0.75,
          max_tokens: 1400,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const items = parseJson(json?.choices?.[0]?.message?.content);
        if (items) return { provider: 'openrouter', items };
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
          generationConfig: { temperature: 0.75, maxOutputTokens: 1400 },
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const items = parseJson(json?.candidates?.[0]?.content?.parts?.[0]?.text);
        if (items) return { provider: 'gemini', items };
      }
    } catch {
      // Fall through
    }
  }

  const FALLBACK_BY_THEME = {
    'Custom ERP & Multi-Branch Operations Modernization': {
      iconKey: 'layers', category: 'custom-erp',
      subtitle: { en: 'Tailored ERP workflows that unify finance, HR & inventory.', ar: 'أنظمة ERP مخصصة توحد المالية والموارد البشرية والمخزون.' },
      points: {
        en: ['Multi-branch inventory, billing & real-time dashboards', '.NET Core, React, Next.js & SQL Server/PostgreSQL', 'Strict RBAC permissions with full IP ownership'],
        ar: ['إدارة المخزون والفوترة وتقارير فورية متعددة الفروع', 'بناء بـ .NET Core و React و Next.js وقواعد بيانات قوية', 'صلاحيات RBAC دقيقة وملكية كاملة للكود والبيانات'],
      },
    },
    'Odoo ERP Implementation, Localization & AI Copilots': {
      iconKey: 'database', category: 'odoo-erp',
      subtitle: { en: 'End-to-end Odoo rollouts tailored to GCC & global operations.', ar: 'تنفيذ وتخصيص Odoo ERP متوافق مع متطلبات الأسواق الخليجية والعالمية.' },
      points: {
        en: ['Custom Odoo modules, accounting & ZATCA/VAT localization', 'API bridges connecting POS, e-commerce & warehouse apps', 'Zero-loss migration, training & ongoing optimization'],
        ar: ['تطوير وحدات Odoo مخصصة والمحاسبة والضريبة المحلية', 'ربط نقاط البيع والمتاجر والمستودعات عبر APIs', 'ترحيل آمن للبيانات وتدريب ودعم فني مستمر'],
      },
    },
    'High-Converting Next.js, React & Laravel Web Apps': {
      iconKey: 'code', category: 'web-apps',
      subtitle: { en: 'Fast, SEO-ready web platforms engineered for conversion.', ar: 'منصات ويب سريعة ومهيأة لمحركات البحث لرفع التحويلات.' },
      points: {
        en: ['React.js, Next.js, TypeScript & PHP/Laravel backends', 'Responsive UI/UX targeting Core Web Vitals LCP < 2.5s', 'Automated Playwright QA & clean REST/GraphQL APIs'],
        ar: ['تطوير بـ React و Next.js و Laravel بأعلى معايير الأداء', 'تصميم متجاوب وسرعة تحميل عالية لتحسين التحويل', 'اختبارات جودة آلية وواجهات API منظمة'],
      },
    },
    'Android (Kotlin), iOS (Swift) & Flutter Mobile Apps': {
      iconKey: 'smartphone', category: 'mobile-apps',
      subtitle: { en: 'Native Kotlin, Swift & Flutter apps built for speed and retention.', ar: 'تطبيقات أصيلة بـ Kotlin و Swift و Flutter سريعة وجذابة للمستخدمين.' },
      points: {
        en: ['Android (Kotlin), iOS (Swift) & cross-platform Flutter', 'Offline sync, push notifications & secure payments', 'App Store & Google Play publishing with ongoing care'],
        ar: ['تطوير Android و iOS و Flutter بأداء عالٍ', 'مزامنة دون اتصال وإشعارات فورية ودفع آمن', 'نشر وإدارة التطبيقات على المتاجر الرسمية'],
      },
    },
    'AI Chatbots, LLM Agents & n8n Workflow Automation': {
      iconKey: 'bot', category: 'ai-automation',
      subtitle: { en: '24/7 AI assistants & n8n workflows that qualify leads automatically.', ar: 'مساعدون أذكياء وأتمتة n8n لتأهيل العملاء على مدار الساعة.' },
      points: {
        en: ['Custom AI chatbots, RAG knowledge bases & LLM agents', 'n8n pipelines syncing CRM, WhatsApp, email & billing', 'Strict safety guardrails with instant human handoff'],
        ar: ['روبوتات محادثة ذكية وبحث معرفي RAG ووكلاء LLM', 'ربط n8n مع CRM و WhatsApp والبريد والفوترة', 'ضوابط أمان دقيقة مع تحويل فوري للفريق البشري'],
      },
    },
    'WordPress, Shopify & WooCommerce Growth Acceleration': {
      iconKey: 'globe', category: 'ecommerce-cms',
      subtitle: { en: 'High-converting Shopify, WordPress & WooCommerce stores tuned for SEO.', ar: 'متاجر Shopify و WordPress و WooCommerce سريعة ومحسّنة للمبيعات.' },
      points: {
        en: ['Custom Shopify & WordPress themes built for speed', 'Streamlined checkout, Stripe/PayPal & shipping sync', 'Technical SEO, JSON-LD schema & Core Web Vitals'],
        ar: ['تصاميم Shopify و WordPress مخصصة وسريعة', 'تحسين الدفع والشحن وتكامل Stripe و PayPal', 'تهيئة SEO تقني ومخططات JSON-LD وسرعة الأداء'],
      },
    },
    'Cloud Architecture, DevOps, CI/CD & Server Security': {
      iconKey: 'shield', category: 'cloud-devops',
      subtitle: { en: 'Resilient cloud infrastructure, CI/CD automation & zero-trust security.', ar: 'بنية سحابية مستقرة وأتمتة CI/CD وأمان متقدم للخوادم.' },
      points: {
        en: ['AWS, Azure & Vercel deployments with zero downtime', 'Automated CI/CD pipelines, backups & uptime alerts', 'OWASP audits, strict RBAC & managed Linux servers'],
        ar: ['استضافة AWS و Azure و Vercel دون انقطاع', 'خطوط نشر CI/CD آلية ونسخ احتياطي ومراقبة', 'مراجعات OWASP وصلاحيات RBAC وإدارة الخوادم'],
      },
    },
    'SaaS MVP Builds, UI/UX Redesigns & Dedicated Engineering': {
      iconKey: 'layers', category: 'saas-mvp',
      subtitle: { en: 'Ship validated SaaS MVPs faster with senior engineering teams.', ar: 'إطلاق سريع لمنصات SaaS وتصاميم UI/UX احترافية مع فرق خبيرة.' },
      points: {
        en: ['Multi-tenant SaaS architecture with Stripe billing', 'Interactive Figma prototypes & design systems', 'Weekly demos with flexible dedicated engineers'],
        ar: ['معمارية SaaS متعددة المستأجرين مع فوترة Stripe', 'نماذج Figma تفاعلية ونظام تصميم متكامل', 'عروض أسبوعية مع مهندسين مخصصين حسب الحاجة'],
      },
    },
  };

  return {
    provider: 'rotated-fallback',
    items: picked.map((theme, idx) => {
      const spec = FALLBACK_BY_THEME[theme] || {
        iconKey: ICON_KEYS[idx % ICON_KEYS.length],
        category: 'consultation',
        subtitle: { en: 'Tailored software architecture for measurable growth.', ar: 'هندسة برمجيات مخصصة لنمو أعمالك.' },
        points: { en: ['Discovery & scope definition', 'Agile delivery & QA', 'Launch & ongoing support'], ar: ['تحليل المتطلبات', 'تطوير واختبار جودة', 'إطلاق ودعم مستمر'] },
      };
      return {
        iconKey: spec.iconKey,
        category: spec.category,
        badge: { en: `Service Focus`, ar: `خدمة مميزة` },
        title: { en: theme, ar: spec.subtitle.ar },
        subtitle: spec.subtitle,
        points: spec.points,
      };
    }),
  };
}

let existingTitles = [];
const hasDb = Boolean((process.env.DATABASE_URL || '').trim());
let prisma = null;

if (hasDb) {
  try {
    const { PrismaClient } = await import('@prisma/client');
    prisma = new PrismaClient();
    const rows = await prisma.brochureFlyer.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: { titleEn: true },
    });
    existingTitles = rows.map((r) => r.titleEn).filter(Boolean);
  } catch (err) {
    console.warn('[brochures-ai-daily] DB read skipped:', err?.message || err);
    prisma = null;
  }
}

const result = await generateFourBrochures(existingTitles);
const records = result.items.slice(0, 4).map((item, idx) => ({
  id: `brochure-${today}-${idx + 1}`,
  iconKey: ICON_KEYS.includes(item.iconKey) ? item.iconKey : ICON_KEYS[idx % ICON_KEYS.length],
  accent: ACCENTS[idx % ACCENTS.length],
  badgeEn: String(item.badge?.en || `Brochure 0${idx + 1}`),
  badgeAr: String(item.badge?.ar || `كتيب ٠${idx + 1}`),
  titleEn: String(item.title?.en || BROCHURE_THEMES[idx]),
  titleAr: String(item.title?.ar || 'حلول برمجية متكاملة'),
  subtitleEn: String(item.subtitle?.en || ''),
  subtitleAr: String(item.subtitle?.ar || ''),
  pointsEnJson: JSON.stringify(Array.isArray(item.points?.en) ? item.points.en.slice(0, 4) : []),
  pointsArJson: JSON.stringify(Array.isArray(item.points?.ar) ? item.points.ar.slice(0, 4) : []),
  category: String(item.category || 'consultation'),
  displayOrder: idx + 1,
  isActive: true,
}));

// 1. Archive JSON
fs.mkdirSync(brochuresDir, { recursive: true });
fs.writeFileSync(
  path.join(brochuresDir, `brochures-${today}.json`),
  JSON.stringify({ date: today, provider: result.provider, brochures: records }, null, 2),
  'utf8'
);

// 2. Render realistic branded A4 PDF brochure with watermark, visual banner, social icons & copyrights
try {
  const htmlBody = records
    .map((r, idx) => {
      const pts = JSON.parse(r.pointsEnJson || '[]');
      const hues = [
        ['#4F46E5', '#06B6D4'],
        ['#10B981', '#06B6D4'],
        ['#8B5CF6', '#EC4899'],
        ['#F59E0B', '#EF4444'],
      ];
      const [c1, c2] = hues[idx % hues.length];
      return `<div class="section" style="position:relative;overflow:hidden;border-left:5px solid ${c1};padding:18px 20px;">
        <div style="position:absolute;right:-10px;bottom:-18px;font-size:38pt;font-weight:900;color:rgba(15,23,42,0.04);transform:rotate(-16deg);pointer-events:none;">CodesNStack</div>
        <div style="display:flex;align-items:center;justify-content:space-between;background:linear-gradient(120deg,${c1},${c2});color:#FFF;padding:10px 14px;border-radius:8px;margin-bottom:10px;">
          <span style="font-weight:900;font-size:11.5pt;">${escapeHtml(r.titleEn)}</span>
          <span style="font-size:7.5pt;font-weight:800;background:rgba(0,0,0,0.22);padding:3px 9px;border-radius:999px;">${escapeHtml(r.badgeEn)}</span>
        </div>
        <p class="pre" style="margin-bottom:8px;color:#334155;font-weight:600;">${escapeHtml(r.subtitleEn)}</p>
        <ul>${pts.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul>
        <div style="margin-top:10px;padding-top:8px;border-top:1px solid #CBD5E1;display:flex;justify-content:space-between;font-size:7.5pt;color:#475569;">
          <span>FB: /CodesNStack • IG: @codesnstack.ai • LI: /company/codesnstack • WA: +968 7419 8879</span>
          <span><strong>codesnstack.com</strong> • © ${year} CodesNStack</span>
        </div>
      </div>`;
    })
    .join('\n');

  const pdfArchive = path.join(brochuresDir, `brochures-${today}.pdf`);
  const pdfLatest = path.join(docsDir, 'brochures-daily.pdf');
  await renderHtmlPdf({
    title: `Digital Consultation Brochure & Service Flyers (${today})`,
    subtitle: `4 Daily AI-Generated Flyers • Provider: ${result.provider} • © ${year} CodesNStack. All rights reserved.`,
    htmlBody,
    outPath: pdfArchive,
  });
  fs.copyFileSync(pdfArchive, pdfLatest);
  console.log(`[brochures-ai-daily] Saved PDF: docs/brochures-daily.pdf & docs/brochures/brochures-${today}.pdf`);
} catch (err) {
  console.warn('[brochures-ai-daily] PDF generation skipped:', err?.message || err);
} finally {
  await closeBrandMediaBrowser();
}

// 3. Sync 4 new flyers to Neon DB (keeps newest 4 active)
if (prisma) {
  try {
    await prisma.$transaction([
      prisma.brochureFlyer.updateMany({
        where: { isActive: true, id: { notIn: records.map((r) => r.id) } },
        data: { isActive: false },
      }),
      ...records.map((r) =>
        prisma.brochureFlyer.upsert({
          where: { id: r.id },
          update: r,
          create: r,
        })
      ),
    ]);
    console.log(`[brochures-ai-daily] Synced 4 brochures to Neon DB (provider: ${result.provider}).`);
  } catch (err) {
    console.warn('[brochures-ai-daily] Neon DB sync warning:', err?.message || err);
  } finally {
    await prisma.$disconnect();
  }
} else {
  console.log(`[brochures-ai-daily] Generated 4 brochures locally (provider: ${result.provider}; DB skipped).`);
}

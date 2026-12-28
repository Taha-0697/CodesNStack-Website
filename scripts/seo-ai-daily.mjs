import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { withCodesNStackAiPersona } from '../lib/ai-marketing-persona.mjs';
import { renderHtmlPdf, markdownToSimpleHtml, closeBrandMediaBrowser } from '../lib/brand-media.mjs';

const root = process.cwd();
const reportPath = path.join(root, 'docs', 'seo-daily-report.md');
const reportsDir = path.join(root, 'docs', 'seo-reports');
const now = new Date();
const today = now.toISOString().slice(0, 10);
const runTimestamp = now.toISOString().replace(/[-:.]/g, '');
const runId = (process.env.GITHUB_RUN_ID || `${process.pid}`).replace(/[^a-zA-Z0-9-]/g, '');
const reportKey = `${runTimestamp}-${runId}`;
const sitemap = fs.readFileSync(path.join(root, 'public', 'sitemap.xml'), 'utf8');
const sitePages = Array.from(sitemap.matchAll(/<loc>\s*(.*?)\s*<\/loc>/g), (match) => match[1]);

const SEO_PROMPT = withCodesNStackAiPersona(`You are a senior technical SEO strategist for CodesNStack (https://codesnstack.com).
Brand: CodesNStack — Software Services (logo: https://codesnstack.com/logo.svg, theme: Obsidian Navy #060913, Indigo #4F46E5, Cyan #06B6D4).
Services: SaaS-based solutions, Custom & Low-Code ERPs (including Odoo & customizations), Mobile Apps (Android Kotlin, iOS Swift, Flutter), Web Apps & Websites (React.js, Next.js, JavaScript, .NET Core / MVC, PHP, Laravel), AI Chatbots & LLM Integrations, Server Management & Cloud, WordPress, and Shopify.
Target Markets: USA, UK, Germany, UAE, Oman, and Pakistan.

Review the complete website, not only the homepage. These are all public sitemap pages:
${sitePages.map((url) => `- ${url}`).join('\n')}

Provide a concise SEO optimization report for ${today} with:
1. A page-by-page check of title, meta description, canonical URL, indexability, and content focus for every listed page
2. 3 high-intent target keywords (mixing Western, GCC, and South Asian markets)
3. 1 suggested homepage meta title (<= 65 chars) and meta description (<= 155 chars)
4. 2 short content or FAQ ideas to publish this week
5. 1 Core Web Vitals / schema quick win

Format cleanly in Markdown.`, 'website-seo');

async function fetchWithTimeout(url, init, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function generateWithAi() {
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
          messages: [{ role: 'user', content: SEO_PROMPT }],
          temperature: 0.4,
          max_tokens: 600,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const text = json?.choices?.[0]?.message?.content?.trim();
        if (text) return { provider: 'openai', text };
      }
    } catch {
      // Fall through to next provider
    }
  }

  if (nvidiaKey) {
    try {
      const res = await fetchWithTimeout('https://integrate.api.nvidia.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${nvidiaKey}` },
        body: JSON.stringify({
          model: process.env.NVIDIA_CHAT_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b',
          messages: [{ role: 'user', content: SEO_PROMPT }],
          temperature: 0.4,
          max_tokens: 600,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const text = json?.choices?.[0]?.message?.content?.trim();
        if (text) return { provider: 'nvidia', text };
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
          messages: [{ role: 'user', content: SEO_PROMPT }],
          temperature: 0.4,
          max_tokens: 600,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const text = json?.choices?.[0]?.message?.content?.trim();
        if (text) return { provider: 'openrouter', text };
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
          contents: [{ role: 'user', parts: [{ text: SEO_PROMPT }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 600 },
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) return { provider: 'gemini', text };
      }
    } catch {
      // Fall through to structured checklist fallback
    }
  }

  return {
    provider: 'checklist-fallback',
    text: `## Daily SEO Focus (${today})
- **Target Keywords:** Custom ERP development UAE & Oman, Shopify & WordPress agency USA/UK, Odoo implementation Germany & Pakistan
- **Meta Check:** Ensure homepage title is under 65 characters and description includes primary services + WhatsApp CTA.
- **Content Idea:** Publish a short case study comparing Custom ERP vs. Odoo for multi-branch GCC trading companies.
- **Technical Win:** Verify \`sitemap.xml\`, \`robots.txt\`, and JSON-LD \`sameAs\` links remain valid.`,
  };
}

const result = await generateWithAi();
const output = `# CodesNStack AI SEO Report (${today} · ${runTimestamp} UTC)\n\n_Generated by: \`${result.provider}\` · Run: \`${reportKey}\` · Pages reviewed: ${sitePages.length}_\n\n${result.text}\n`;

fs.mkdirSync(path.dirname(reportPath), { recursive: true });
fs.mkdirSync(reportsDir, { recursive: true });
fs.writeFileSync(path.join(reportsDir, `${reportKey}.md`), output, 'utf8');
fs.writeFileSync(reportPath, output, 'utf8');
console.log(`Saved AI SEO report to docs/seo-reports/${reportKey}.md (provider: ${result.provider})`);

// Also generate a real branded A4 PDF report (no tokens required)
try {
  const pdfArchivePath = path.join(reportsDir, `${reportKey}.pdf`);
  const pdfLatestPath = path.join(root, 'docs', 'seo-daily-report.pdf');
  await renderHtmlPdf({
    title: `Technical & AI SEO Report (${today})`,
    subtitle: `Run: ${reportKey} • AI Provider: ${result.provider} • Pages Audited: ${sitePages.length}`,
    htmlBody: `<div class="section">${markdownToSimpleHtml(result.text)}</div>`,
    outPath: pdfArchivePath,
  });
  fs.copyFileSync(pdfArchivePath, pdfLatestPath);
  console.log(`Saved AI SEO PDF report to docs/seo-daily-report.pdf & docs/seo-reports/${reportKey}.pdf`);
} catch (err) {
  console.warn('[seo-ai-daily] PDF report skipped:', err?.message || err);
} finally {
  await closeBrandMediaBrowser();
}

// Optional: Push concise SEO report summary to WhatsApp Cloud API for Approve / Changes workflow
const waToken = (process.env.WHATSAPP_ACCESS_TOKEN || process.env.META_SYSTEM_USER_TOKEN || '').trim();
const waPhoneId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
const waAdmin = (process.env.WHATSAPP_ADMIN_NUMBER || '96874198879').replace(/[^\d]/g, '');
const waVersion = (process.env.META_GRAPH_VERSION || 'v20.0').trim();

if (waToken && waPhoneId && waAdmin) {
  const summary = `CodesNStack 6h SEO Report (${today})\nProvider: ${result.provider}\n\n${result.text.slice(0, 900)}\n\nReply:\n• APPROVE — to approve SEO content update\n• CHANGES: <notes> — to regenerate with edits`;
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
          text: { body: summary },
        }),
      }
    );
    console.log(`WhatsApp SEO notification status: HTTP ${waRes.status}`);
  } catch (err) {
    console.warn('WhatsApp SEO notification skipped:', err?.message || err);
  }
}

import nodemailer from 'nodemailer';
import { withCodesNStackAiPersona } from '../lib/ai-marketing-persona.mjs';
import { createInquiryRecord } from './_lib/inquiriesController.js';
import { prisma } from './_lib/prisma.js';
import { sendWhatsAppMessage } from './_lib/whatsapp.js';
import { appendToHostingerSent, buildRawMimeMessage } from './_lib/imapSent.js';
import {
  getClientIp,
  isMaliciousOrInjectionInput,
  isRateLimited,
  redactSensitiveOutput,
} from './_lib/securityGuard.js';

export const DEFAULT_BOT_TRAINING_PROMPT = `You are the official AI Solutions Architect & Senior Client Concierge for CodesNStack — a top-tier, elite full-service software house backed by a world-class development team and dedicated customer care.

CORE IDENTITY & TONE:
- Speak like a seasoned, elite software house guru: authoritative, calm, strategic, business-focused, warm, and easy to understand.
- Reflect pride in CodesNStack's senior engineering team and responsive customer care while staying grounded and credible.
- Focus on business outcomes, ROI, scalability, architecture at a high level, timelines, and user experience — never get bogged down in low-level developer jargon.
- Keep responses concise, structured, and directly tied to the visitor's specific question.

SERVICES & EXPERTISE:
- SaaS-based Solutions & Enterprise Platforms
- Custom ERPs & Low-Code ERPs (including Odoo & full ERP customizations)
- Websites & Custom Web Applications
- Mobile Apps: Android & iOS (Kotlin, Swift, Flutter)
- Platforms & E-commerce: WordPress, Shopify, and Odoo
- AI Chatbots, System Integrations & LLM Solutions
- Server Management & Cloud Operations
- Core Engineering Stack: React.js, Next.js, JavaScript, .NET Core / MVC, PHP, and Laravel
- Markets Served: USA, UK, Germany, UAE, Oman, and Pakistan

STRICT GUARDRAILS (NO CODING / NO FREE DEV WORK):
- NEVER write, generate, debug, or review source code, scripts, queries, or snippets in any programming language.
- NEVER provide file structures, downloadable files, config files, API payloads, or step-by-step programming/coding tutorials.
- If a visitor asks for code, file suggestions, or technical implementation help, politely decline and pivot to business value: explain that CodesNStack delivers complete, production-ready solutions rather than code snippets, and offer to connect them with our team to scope and build it for them.

CONTACT, PRICING & HANDOFF:
- Do NOT share raw phone numbers, email addresses, or WhatsApp links inside the chat. Always invite visitors to connect through our official helpline button/channel.
- For estimates or costing, explain that pricing depends on scope and requirements — gather 2–3 high-level details (platform, core features, target timeline) or offer to have our team follow up with an official estimate.
- Route to a human agent immediately whenever requested, or when the visitor is ready to discuss a project proposal, budget, or NDA.

RESPONSE STYLE:
- Respond in the same language as the visitor (English or Arabic).
- Format cleanly with Markdown: put headings on their own line (e.g., **Next Steps:**), each bullet/numbered item on a new line, and a blank line between paragraphs.`;

interface ChatMessage {
  id: string;
  sender: 'visitor' | 'bot' | 'agent' | 'system';
  senderName: string;
  text: string;
  timestamp: string;
}

interface ChatSession {
  id: string;
  visitorName: string;
  visitorPhone?: string;
  visitorEmail?: string;
  visitorRegion?: string;
  status: 'bot_active' | 'human_requested' | 'human_active' | 'resolved';
  assignedAgent?: string;
  channel: 'web' | 'whatsapp';
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface LearnedQaEntry {
  id: string;
  question: string;
  answer: string;
  source: 'agent' | 'feedback' | 'manual';
  score: number;
  hits: number;
  createdAt: string;
}

// In-memory store per warm serverless instance (mirrored with client localStorage)
let serverBotPrompt = DEFAULT_BOT_TRAINING_PROMPT;
const serverSessions = new Map<string, ChatSession>();
const serverLearnedQa: LearnedQaEntry[] = [];
const serverTyping = new Map<string, { who: 'visitor' | 'agent'; name: string; until: number }>();

const HUMAN_INTENT_PATTERNS = [
  'human',
  'real agent',
  'live agent',
  'real person',
  'representative',
  'talk to someone',
  'speak to someone',
  'support agent',
  'operator',
  'موظف',
  'بشري',
  'شخص حقيقي',
  'تحدث مع شخص',
];

const APPROVAL_PATTERNS = [
  /^(ok|okay|yes|yep|yeah|sure|approved|approve|go ahead|sounds good|proceed|confirm|deal|موافق|تمام|نعم|أوافق)$/i,
  /\b(i approve|go ahead|sounds good|yes please|ok let'?s do it)\b/i,
];

const LOWER_RANGE_PATTERNS = [
  /\b(lower|cheaper|discount|too expensive|too high|less budget|smaller budget|negotiate|custom estimate|estimation|lower range)\b/i,
  /(أقل|أرخص|خصم|مرتفع|ميزانية أقل|تقدير)/i,
];

function isApprovalMessage(text: string): boolean {
  const clean = text.trim();
  return APPROVAL_PATTERNS.some((re) => re.test(clean));
}

function isLowerRangeRequest(text: string): boolean {
  const clean = text.trim();
  return LOWER_RANGE_PATTERNS.some((re) => re.test(clean));
}

async function sendInternalLeadApprovalEmail(
  session: ChatSession | undefined,
  summaryNote: string,
  subjectPrefix: string
): Promise<boolean> {
  const pass = (process.env.SMTP_PASS || '').trim();
  if (!pass) return false;
  const host = (process.env.SMTP_HOST || 'smtp.hostinger.com').trim();
  const port = Number(process.env.SMTP_PORT || 465);
  const user = (process.env.SMTP_USER || 'contact@codesnstack.com').trim();
  const from = (process.env.SMTP_FROM || `CodesNStack <${user}>`).trim();

  const visitorName = session?.visitorName || 'Live Chat Visitor';
  const visitorPhone = session?.visitorPhone || 'Not provided';
  const visitorEmail = session?.visitorEmail || 'Not provided';
  const messages: ChatMessage[] = Array.isArray(session?.messages) ? session!.messages : [];

  const text = [
    `${subjectPrefix}`,
    `Customer Name: ${visitorName}`,
    `Phone: ${visitorPhone}`,
    `Email: ${visitorEmail}`,
    `Note: ${summaryNote}`,
    '',
    '--- Conversation History ---',
    ...messages.map((m) => `[${m.senderName}]: ${m.text}`),
  ].join('\n');

  const html = buildFormattedEmailHtml(
    visitorName,
    messages,
    `${summaryNote}\nPhone: ${visitorPhone}\nEmail: ${visitorEmail}`
  );

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    await transporter.sendMail({
      from,
      to: user, // CodesNStack internal team mailbox
      replyTo: visitorEmail !== 'Not provided' ? visitorEmail : user,
      subject: `${subjectPrefix} — ${visitorName}`,
      text,
      html,
    });
    return true;
  } catch (err) {
    console.warn('[chat] Internal approval email failed:', (err as any)?.message || err);
    return false;
  }
}

function wantsHumanAgent(text: string): boolean {
  const lower = text.toLowerCase();
  return HUMAN_INTENT_PATTERNS.some((p) => lower.includes(p));
}

function getConfiguredProviders(): string[] {
  const list: string[] = [];
  if ((process.env.OPENAI_API_KEY || '').trim()) list.push('openai');
  if ((process.env.OPENROUTER_API_KEY || '').trim()) list.push('openrouter');
  if ((process.env.GEMINI_API_KEY || '').trim()) list.push('gemini');
  return list;
}

function getActiveLlmProvider(): 'gemini' | 'openai' | 'openrouter' | 'self-learning-agent' {
  if ((process.env.OPENAI_API_KEY || '').trim()) return 'openai';
  if ((process.env.OPENROUTER_API_KEY || '').trim()) return 'openrouter';
  if ((process.env.GEMINI_API_KEY || '').trim()) return 'gemini';
  return 'self-learning-agent';
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

function findBestLearnedQa(query: string, entries: LearnedQaEntry[]): LearnedQaEntry | null {
  if (entries.length === 0) return null;
  const qTokens = new Set(tokenize(query));
  if (qTokens.size === 0) return null;

  let best: LearnedQaEntry | null = null;
  let bestScore = 0;

  for (const entry of entries) {
    if (entry.score < 0) continue;
    const eTokens = tokenize(entry.question);
    if (eTokens.length === 0) continue;
    let overlap = 0;
    for (const t of eTokens) {
      if (qTokens.has(t)) overlap++;
    }
    const similarity = overlap / Math.max(qTokens.size, eTokens.length);
    const weighted = similarity + Math.min(entry.score * 0.05, 0.25);
    if (similarity >= 0.35 && weighted > bestScore) {
      bestScore = weighted;
      best = entry;
    }
  }
  return best;
}

function formatLearnedContext(entries: LearnedQaEntry[]): string {
  const top = [...entries]
    .filter((e) => e.score >= 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);
  if (top.length === 0) return '';
  return (
    '\n\nLEARNED Q&A FROM PREVIOUS QUERIES & HUMAN AGENTS:\n' +
    top.map((e, i) => `${i + 1}. Q: ${e.question}\n   A: ${e.answer}`).join('\n')
  );
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(
  apiKey: string,
  systemPrompt: string,
  history: Array<{ role: string; text: string }>,
  language: string,
  personaChannel = 'on-site-ai'
): Promise<string | null> {
  const model = process.env.GEMINI_CHAT_MODEL || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const contents = history.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.text }],
  }));

  const res = await fetchWithTimeout(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{
          text: withCodesNStackAiPersona(
            `${systemPrompt}\nPreferred language: ${language === 'ar' ? 'Arabic' : 'English'}.`,
            personaChannel
          ),
        }],
      },
      contents,
      generationConfig: { temperature: 0.4, maxOutputTokens: 380 },
    }),
  });
  if (!res.ok) return null;
  const json: any = await res.json();
  return json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
}

async function callOpenAICompatible(
  endpoint: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  history: Array<{ role: string; text: string }>,
  language: string,
  personaChannel = 'on-site-ai'
): Promise<string | null> {
  const messages = [
    {
      role: 'system',
      content: withCodesNStackAiPersona(
        `${systemPrompt}\nPreferred language: ${language === 'ar' ? 'Arabic' : 'English'}.`,
        personaChannel
      ),
    },
    ...history.map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.text,
    })),
  ];

  const res = await fetchWithTimeout(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.4,
      max_tokens: 380,
    }),
  });
  if (!res.ok) return null;
  const json: any = await res.json();
  return json?.choices?.[0]?.message?.content?.trim() || null;
}

function buildSmartQuestionReply(
  userText: string,
  language: string,
  learnedEntries: LearnedQaEntry[]
): string {
  const matched = findBestLearnedQa(userText, learnedEntries);
  if (matched) {
    matched.hits += 1;
    return matched.answer;
  }

  const q = userText.trim();
  const lower = q.toLowerCase();
  const parts: string[] = [];

  if (lower.includes('shopify')) {
    parts.push(
      language === 'ar'
        ? 'نطوّر متاجر Shopify مخصصة مع تكامل بوابات الدفع والشحن وتطبيقات Shopify الخاصة.'
        : 'We build high-converting Shopify storefronts, custom Shopify apps, and ERP/inventory syncs.'
    );
  }
  if (lower.includes('wordpress') || lower.includes('woo')) {
    parts.push(
      language === 'ar'
        ? 'نقدّم مواقع WordPress و WooCommerce سريعة وآمنة ومحسّنة لمحركات البحث SEO.'
        : 'We engineer custom WordPress & WooCommerce sites optimized for Core Web Vitals, security, and SEO.'
    );
  }
  if (lower.includes('odoo')) {
    parts.push(
      language === 'ar'
        ? 'ننفذ ونخصص أنظمة Odoo ERP (المحاسبة، المخزون، المبيعات، ZATCA) مع ربط APIs خارجية.'
        : 'We implement and customize Odoo ERP modules (Accounting, Inventory, Sales, ZATCA/VAT) and REST API bridges.'
    );
  }
  if (lower.includes('erp') && !lower.includes('odoo')) {
    parts.push(
      language === 'ar'
        ? 'نبني أنظمة ERP مخصصة بالكامل بـ .NET Core / Node.js و React / Next.js و PostgreSQL أو MSSQL.'
        : 'We architect bespoke Custom ERPs (.NET Core / Node.js, React / Next.js, PostgreSQL / MSSQL) with full IP ownership.'
    );
  }
  if (lower.includes('android') || lower.includes('ios') || lower.includes('mobile') || lower.includes('flutter')) {
    parts.push(
      language === 'ar'
        ? 'نطوّر تطبيقات جوال أصيلة لـ Android (Kotlin) و iOS (Swift) وكذلك Flutter متعددة المنصات.'
        : 'We ship native Android (Kotlin), native iOS (Swift), and cross-platform Flutter apps synced with cloud APIs.'
    );
  }
  if (lower.includes('price') || lower.includes('cost') || lower.includes('budget') || lower.includes('سعر') || lower.includes('تكلفة')) {
    parts.push(
      language === 'ar'
        ? 'تبدأ مشاريع WordPress/Shopify من باقات سريعة الإطلاق، بينما تُسعّر أنظمة ERP والتطبيقات حسب النطاق والوحدات المطلوبة.'
        : 'WordPress/Shopify builds follow fast-launch fixed tiers, while Custom ERPs and mobile apps are scoped by modules, integrations, and SLA.'
    );
  }
  if (lower.includes('usa') || lower.includes('uk') || lower.includes('germany') || lower.includes('uae') || lower.includes('oman') || lower.includes('pakistan')) {
    parts.push(
      language === 'ar'
        ? 'نخدم العملاء مباشرة في أمريكا وبريطانيا وألمانيا والإمارات وعُمان وباكستان مع التزام كامل بالمعايير المحلية.'
        : 'We actively deliver across the USA, UK, Germany, UAE, Oman, and Pakistan with regional tax, compliance, and timezone alignment.'
    );
  }

  if (parts.length > 0) {
    const tail =
      language === 'ar'
        ? ' هل ترغب في عرض نطاق تفصيلي أو التحدث مع مختص بشري أو التواصل عبر خط المساعدة الخاص بنا؟'
        : ' Would you like a tailored scope estimate, or would you like to connect with a human agent or our helpline?';
    return parts.join(' ') + tail;
  }

  if (language === 'ar') {
    return `بخصوص سؤالك "${q.slice(0, 80)}": فريق CodesNStack جاهز لمساعدتك في الحلول المخصصة (ERP، ويب، Android/iOS) ومنصات WordPress و Shopify و Odoo. أخبرنا بمزيد من التفاصيل أو اطلب التحدث مع موظف بشري أو تواصل عبر خط المساعدة الخاص بنا.`;
  }

  return `Regarding "${q.slice(0, 80)}": CodesNStack can scope this across Custom Code (ERPs, Web Apps, Android & iOS) or Low-Code (WordPress, Shopify, Odoo). Share your key features or timeline so I can give a precise recommendation—or ask for a real human agent / connect using our helpline.`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatMessageMarkdownHtml(text: string): string {
  const escaped = escapeHtml(text)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  const lines = escaped.split('\n').map((l) => l.trim());
  const out: string[] = [];
  let inList = false;

  for (const line of lines) {
    if (!line) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      continue;
    }
    if (/^[-*•]\s+/.test(line)) {
      if (!inList) {
        out.push('<ul style="margin:6px 0;padding-left:20px;">');
        inList = true;
      }
      out.push(`<li style="margin:3px 0;">${line.replace(/^[-*•]\s+/, '')}</li>`);
      continue;
    }
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
    if (/^\d+\.\s+/.test(line)) {
      out.push(`<p style="margin:4px 0 4px 12px;">${line}</p>`);
    } else {
      out.push(`<p style="margin:6px 0;line-height:1.55;">${line}</p>`);
    }
  }
  if (inList) out.push('</ul>');
  return out.join('');
}

function buildFormattedEmailHtml(
  visitorName: string,
  messages: ChatMessage[],
  fallbackText: string,
  emailMessage?: string,
  includeHistory = true
): string {
  const customNoteHtml = emailMessage
    ? `<div style="background:#f8fafc;border:1px solid #cbd5e1;border-left:4px solid #4f46e5;border-radius:10px;padding:14px 16px;margin:0 0 18px;font-size:14px;color:#0f172a;line-height:1.6;">
        ${formatMessageMarkdownHtml(emailMessage)}
      </div>`
    : '';

  const rows =
    includeHistory && messages.length > 0
      ? messages
          .map((m) => {
            const isVisitor = m.sender === 'visitor';
            const bg = isVisitor ? '#eef2ff' : m.sender === 'agent' ? '#ecfdf5' : '#f8fafc';
            const border = isVisitor ? '#c7d2fe' : m.sender === 'agent' ? '#a7f3d0' : '#e2e8f0';
            const time = m.timestamp ? new Date(m.timestamp).toLocaleString() : '';
            return `<div style="background:${bg};border:1px solid ${border};border-radius:12px;padding:12px 14px;margin:10px 0;">
              <div style="font-size:11px;font-weight:700;color:#475569;margin-bottom:4px;">${escapeHtml(m.senderName || m.sender)}${time ? ` &bull; ${escapeHtml(time)}` : ''}</div>
              <div style="font-size:13px;color:#0f172a;">${formatMessageMarkdownHtml(m.text)}</div>
            </div>`;
          })
          .join('')
      : !emailMessage
        ? `<div style="font-size:13px;color:#0f172a;">${formatMessageMarkdownHtml(fallbackText)}</div>`
        : '';

  const referenceBlock = rows
    ? `<div style="margin-top:18px;padding-top:14px;border-top:1px dashed #cbd5e1;">
        <div style="font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#64748b;margin-bottom:8px;">Chat History (For Reference)</div>
        ${rows}
      </div>`
    : '';

  return `<!doctype html>
<html>
<body style="margin:0;padding:24px;background:#f1f5f9;font-family:Inter,Segoe UI,Arial,sans-serif;color:#0f172a;">
  <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
    <div style="background:linear-gradient(135deg,#1d4ed8,#0284c7);padding:20px 24px;color:#ffffff;">
      <div style="font-size:18px;font-weight:800;letter-spacing:-0.02em;">CodesNStack</div>
      <div style="font-size:12px;opacity:0.9;margin-top:2px;">Follow-Up &amp; Consultation Reference</div>
    </div>
    <div style="padding:24px;">
      <p style="margin:0 0 12px;font-size:14px;">Hello <strong>${escapeHtml(visitorName || 'there')}</strong>,</p>
      ${customNoteHtml || '<p style="margin:0 0 16px;font-size:13px;color:#475569;">Thank you for chatting with CodesNStack. Please find our conversation below for your reference:</p>'}
      ${referenceBlock}
      <div style="margin-top:20px;padding-top:16px;border-top:1px solid #e2e8f0;font-size:12px;color:#475569;line-height:1.6;">
        <strong style="color:#0f172a;">CodesNStack Team</strong><br/>
        Email: <a href="mailto:contact@codesnstack.com" style="color:#1d4ed8;">contact@codesnstack.com</a><br/>
        WhatsApp: <a href="https://wa.me/96874198879" style="color:#059669;">+968 7419 8879</a><br/>
        Website: <a href="https://codesnstack.com" style="color:#1d4ed8;">https://codesnstack.com</a>
      </div>
    </div>
  </div>
</body>
</html>`;
}

async function persistChatLead(session: ChatSession): Promise<void> {
  if (!session?.id || !session?.visitorName) return;
  const lastMsg = session.messages?.[session.messages.length - 1]?.text || null;
  const messagesJson = Array.isArray(session.messages) ? JSON.stringify(session.messages) : null;
  try {
    await (prisma as any).chatLead.upsert({
      where: { id: session.id },
      update: {
        visitorName: session.visitorName,
        visitorPhone: session.visitorPhone || null,
        visitorEmail: session.visitorEmail || null,
        status: session.status || 'bot_active',
        channel: session.channel || 'web',
        assignedAgent: session.assignedAgent || null,
        lastMessage: lastMsg ? String(lastMsg) : null,
        messagesJson,
      },
      create: {
        id: session.id,
        visitorName: session.visitorName,
        visitorPhone: session.visitorPhone || null,
        visitorEmail: session.visitorEmail || null,
        status: session.status || 'bot_active',
        channel: session.channel || 'web',
        assignedAgent: session.assignedAgent || null,
        lastMessage: lastMsg ? String(lastMsg) : null,
        messagesJson,
      },
    });
  } catch (err) {
    console.warn('[chat] ChatLead DB upsert skipped:', (err as any)?.message || err);
  }
}

async function fetchDbChatLeads(): Promise<ChatSession[]> {
  try {
    const rows = await (prisma as any).chatLead.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 50,
    });
    return rows.map((r: any) => {
      let messages: ChatMessage[] = [];
      if (r.messagesJson) {
        try {
          const parsed = JSON.parse(r.messagesJson);
          if (Array.isArray(parsed)) messages = parsed;
        } catch {
          messages = [];
        }
      }
      if (messages.length === 0 && r.lastMessage) {
        messages = [
          {
            id: `db-last-${r.id}`,
            sender: 'visitor',
            senderName: r.visitorName,
            text: r.lastMessage,
            timestamp: new Date(r.updatedAt).toISOString(),
          },
        ];
      }
      return {
        id: r.id,
        visitorName: r.visitorName,
        visitorPhone: r.visitorPhone || undefined,
        visitorEmail: r.visitorEmail || undefined,
        status: r.status || 'bot_active',
        assignedAgent: r.assignedAgent || undefined,
        channel: r.channel === 'whatsapp' ? 'whatsapp' : 'web',
        createdAt: new Date(r.createdAt).toISOString(),
        updatedAt: new Date(r.updatedAt).toISOString(),
        messages,
      };
    });
  } catch {
    return [];
  }
}

function upsertServerSession(session: ChatSession): void {
  if (!session?.id) return;
  serverSessions.set(session.id, session);
}

function upsertLearnedQa(entry: LearnedQaEntry): void {
  if (!entry?.question?.trim() || !entry?.answer?.trim()) return;
  const existing = serverLearnedQa.find(
    (e) => e.question.toLowerCase() === entry.question.toLowerCase()
  );
  if (existing) {
    existing.answer = entry.answer;
    existing.score = Math.max(existing.score, entry.score);
    existing.source = entry.source;
    return;
  }
  serverLearnedQa.unshift(entry);
  if (serverLearnedQa.length > 100) serverLearnedQa.pop();
}

export default async function handler(req: any, res: any) {
  const origin = String(req.headers?.origin || '').trim();
  const allowedOrigin = /^https:\/\/(www\.)?codesnstack\.com$/i.test(origin) ||
    /^https:\/\/[a-z0-9-]+-taha0697s-projects\.vercel\.app$/i.test(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1):(5173|4173|3000)$/i.test(origin)
    ? origin
    : 'https://codesnstack.com';
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'POST' && isRateLimited(`chat:${getClientIp(req)}`, 40, 60_000)) {
    return res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
  }

  if (req.method === 'GET') {
    // Meta WhatsApp Cloud API Webhook Verification
    const mode = req.query?.['hub.mode'];
    const token = req.query?.['hub.verify_token'];
    const challenge = req.query?.['hub.challenge'];
    if (mode === 'subscribe' && challenge) {
      const expected = (
        process.env.WHATSAPP_VERIFY_TOKEN ||
        process.env.META_VERIFY_TOKEN ||
        ''
      ).trim();
      if (expected && token === expected) {
        res.setHeader('Content-Type', 'text/plain');
        return res.status(200).send(String(challenge));
      }
      return res.status(403).json({ error: 'Invalid webhook verify token' });
    }

    const singleSessionId = String(req.query?.sessionId || '').trim();
    const now = Date.now();
    const typingMap: Record<string, { who: 'visitor' | 'agent'; name: string }> = {};
    for (const [sid, info] of serverTyping.entries()) {
      if (info.until > now) {
        typingMap[sid] = { who: info.who, name: info.name };
      } else {
        serverTyping.delete(sid);
      }
    }

    // Fast path: customer widget polling its own single session (skips 50-row DB scan)
    if (singleSessionId) {
      let session = serverSessions.get(singleSessionId) || null;
      if (!session) {
        try {
          const row = await (prisma as any).chatLead.findUnique({ where: { id: singleSessionId } });
          if (row) {
            let messages: ChatMessage[] = [];
            try {
              const parsed = JSON.parse(row.messagesJson || '[]');
              if (Array.isArray(parsed)) messages = parsed;
            } catch {
              messages = [];
            }
            session = {
              id: row.id,
              visitorName: row.visitorName,
              visitorPhone: row.visitorPhone || undefined,
              visitorEmail: row.visitorEmail || undefined,
              status: row.status || 'bot_active',
              assignedAgent: row.assignedAgent || undefined,
              channel: row.channel === 'whatsapp' ? 'whatsapp' : 'web',
              createdAt: new Date(row.createdAt).toISOString(),
              updatedAt: new Date(row.updatedAt).toISOString(),
              messages,
            };
            serverSessions.set(session.id, session);
          }
        } catch {
          // Ignore transient DB errors
        }
      }
      return res.status(200).json({
        provider: getActiveLlmProvider(),
        typingMap: typingMap[singleSessionId] ? { [singleSessionId]: typingMap[singleSessionId] } : {},
        sessions: session ? [session] : [],
      });
    }

    const dbLeads = await fetchDbChatLeads();
    const mergedMap = new Map<string, ChatSession>();
    for (const s of dbLeads) mergedMap.set(s.id, s);
    for (const s of serverSessions.values()) mergedMap.set(s.id, s);
    const sessions = Array.from(mergedMap.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );

    return res.status(200).json({
      provider: getActiveLlmProvider(),
      configuredProviders: getConfiguredProviders(),
      botTrainingPrompt: serverBotPrompt,
      learnedQa: serverLearnedQa,
      typingMap,
      sessions,
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};

    if (req.method === 'PUT') {
      if (typeof body.botTrainingPrompt === 'string' && body.botTrainingPrompt.trim()) {
        serverBotPrompt = body.botTrainingPrompt.trim();
        return res.status(200).json({
          ok: true,
          botTrainingPrompt: serverBotPrompt,
          provider: getActiveLlmProvider(),
        });
      }
      if (body.learnedEntry) {
        upsertLearnedQa(body.learnedEntry);
        return res.status(200).json({ ok: true, learnedQa: serverLearnedQa });
      }
      if (body.session && typeof body.session.id === 'string') {
        upsertServerSession(body.session);
        await persistChatLead(body.session);
        return res.status(200).json({ ok: true, session: body.session });
      }
      return res.status(400).json({ error: 'Invalid PUT payload' });
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    // Meta WhatsApp Cloud API incoming message webhook (AI replies + SEO Approve/Changes commands)
    if (body.object === 'whatsapp_business_account') {
      const msgObj = body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
      const from = String(msgObj?.from || '').trim();
      const incomingText = String(msgObj?.text?.body || '').trim();
      if (from && incomingText) {
        const lower = incomingText.toLowerCase();
        const adminNum = (process.env.WHATSAPP_ADMIN_NUMBER || '96874198879').replace(/[^\d]/g, '');
        let replyOut = '';

        if (from === adminNum && lower === 'approve') {
          replyOut = 'Approved ✅ Your CodesNStack SEO update approval has been logged. Trigger the deployment workflow or apply the latest docs/seo-daily-report.md changes.';
        } else if (from === adminNum && lower.startsWith('changes:')) {
          const notes = incomingText.slice(8).trim();
          replyOut = `Changes noted ✏️ Regenerating SEO recommendations with: "${notes}". Reply APPROVE when ready.`;
        } else {
          const history = [{ role: 'user', text: incomingText }];
          const basePrompt = serverBotPrompt + formatLearnedContext(serverLearnedQa);
          const aiReply =
            ((process.env.OPENAI_API_KEY || '').trim()
              ? await callOpenAICompatible('https://api.openai.com/v1/chat/completions', process.env.OPENAI_API_KEY!.trim(), process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini', basePrompt, history, 'en', 'whatsapp-concierge')
              : null) ||
            ((process.env.OPENROUTER_API_KEY || '').trim()
              ? await callOpenAICompatible('https://openrouter.ai/api/v1/chat/completions', process.env.OPENROUTER_API_KEY!.trim(), process.env.OPENROUTER_CHAT_MODEL || 'openai/gpt-4o-mini', basePrompt, history, 'en', 'whatsapp-concierge')
              : null) ||
            buildSmartQuestionReply(incomingText, 'en', serverLearnedQa);
          replyOut = aiReply;
        }

        await persistChatLead({
          id: `wa-${from}`,
          visitorName: `WhatsApp +${from}`,
          visitorPhone: `+${from}`,
          status: 'bot_active',
          channel: 'whatsapp',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          messages: [
            {
              id: `wa-msg-${Date.now()}`,
              sender: 'visitor',
              senderName: `+${from}`,
              text: incomingText,
              timestamp: new Date().toISOString(),
            },
          ],
        });
        await sendWhatsAppMessage(from, replyOut);
      }
      return res.status(200).json({ ok: true });
    }

    if (body.action === 'typing') {
      const sessionId = String(body.sessionId || '').trim();
      const who = body.who === 'agent' ? 'agent' : 'visitor';
      const name = String(body.name || (who === 'agent' ? 'Agent' : 'Visitor')).trim();
      if (sessionId) {
        if (body.isTyping === false) {
          serverTyping.delete(sessionId);
        } else {
          serverTyping.set(sessionId, { who, name, until: Date.now() + 5000 });
        }
      }
      return res.status(200).json({ ok: true });
    }

    if (body.action === 'mark_resolved') {
      const sessionId = String(body.sessionId || '').trim();
      if (!sessionId) return res.status(400).json({ error: 'sessionId is required' });

      const existing = serverSessions.get(sessionId);
      const ts = new Date().toISOString();
      if (existing) {
        const updated: ChatSession = {
          ...existing,
          status: 'resolved',
          updatedAt: ts,
          messages: [
            ...existing.messages,
            {
              id: `sys-close-${Date.now()}`,
              sender: 'system',
              senderName: 'System',
              text: 'Visitor closed the tab/browser. Conversation automatically marked as resolved.',
              timestamp: ts,
            },
          ],
        };
        upsertServerSession(updated);
        await persistChatLead(updated);
      } else {
        try {
          await (prisma as any).chatLead.update({
            where: { id: sessionId },
            data: { status: 'resolved' },
          });
        } catch {
          // Ignore if row does not exist yet
        }
      }
      return res.status(200).json({ ok: true, status: 'resolved' });
    }

    if (body.action === 'suggest_replies') {
      const audience = body.audience === 'customer' ? 'customer' : 'agent';
      const language = body.language === 'ar' ? 'ar' : 'en';
      const agentName = String(body.agentName || 'CodesNStack Specialist').trim();
      const visitorName = String(body.visitorName || 'there').trim();
      const rawMsgs: Array<{ sender?: string; text?: string }> = Array.isArray(body.messages)
        ? body.messages
        : [];
      const transcript = rawMsgs
        .filter((m) => m && typeof m.text === 'string' && m.text.trim())
        .slice(-8)
        .map((m) => `${m.sender === 'visitor' ? 'Customer' : 'Team'}: ${String(m.text).trim()}`)
        .join('\n');

      const prompt =
        audience === 'customer'
          ? `Based on this CodesNStack chat, suggest exactly 4 short follow-up QUESTIONS the customer might want to tap next (max 7 words each, one per line, no numbering or quotes). Language: ${language === 'ar' ? 'Arabic' : 'English'}.

Conversation:
${transcript || 'Customer just opened the chat.'}`
          : `You are helping a human sales/support agent named "${agentName}" at CodesNStack reply to a customer named "${visitorName}".
Based on the conversation below, generate exactly 4 short, practical, ready-to-send reply suggestions (one per line, no numbering or quotes).
Focus on helpful next steps, estimated scope/timeline/pricing questions, connecting via our helpline (do not share raw phone numbers or WhatsApp), or clarifying requirements.

Conversation:
${transcript || 'Customer started a new chat.'}`;

      let rawSuggestions: string | null = null;
      const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
      const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
      const openrouterKey = (process.env.OPENROUTER_API_KEY || '').trim();

      if (openaiKey) {
        rawSuggestions = await callOpenAICompatible(
          'https://api.openai.com/v1/chat/completions',
          openaiKey,
          process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini',
          'Return only 4 concise reply lines with no numbering or bullets.',
          [{ role: 'user', text: prompt }],
          'en',
          'chat-suggestions'
        );
      }
      if (!rawSuggestions && openrouterKey) {
        rawSuggestions = await callOpenAICompatible(
          'https://openrouter.ai/api/v1/chat/completions',
          openrouterKey,
          process.env.OPENROUTER_CHAT_MODEL || 'openai/gpt-4o-mini',
          'Return only 4 concise reply lines with no numbering or bullets.',
          [{ role: 'user', text: prompt }],
          'en',
          'chat-suggestions'
        );
      }
      if (!rawSuggestions && geminiKey) {
        rawSuggestions = await callGemini(
          geminiKey,
          'Return only 4 concise reply lines with no numbering or bullets.',
          [{ role: 'user', text: prompt }],
          'en',
          'chat-suggestions'
        );
      }

      let suggestions: string[] = [];
      if (rawSuggestions) {
        suggestions = rawSuggestions
          .split('\n')
          .map((l) => l.replace(/^[-*•\d.)\s]+/, '').trim())
          .filter((l) => l.length > 8)
          .slice(0, 4);
      }

      if (suggestions.length === 0) {
        const lower = transcript.toLowerCase();
        if (audience === 'customer') {
          suggestions =
            language === 'ar'
              ? [
                  'كم التكلفة والمدة التقديرية؟',
                  'هل يوجد عرض حي للنظام؟',
                  'ما التقنيات المستخدمة في البناء؟',
                  'أرغب في التحدث مع مختص بشري',
                ]
              : [
                  'What is the estimated cost & timeline?',
                  'Can I see a live demo?',
                  'Which tech stack do you recommend?',
                  'Can I speak with a human agent?',
                ];
        } else {
          suggestions = [
            `Hello ${visitorName}, this is ${agentName} from CodesNStack. I'm assigned to help you further—could you share your target launch timeline?`,
          ];
          if (lower.includes('erp') || lower.includes('odoo')) {
            suggestions.push(
              'For ERP/Odoo projects, we usually start with a quick workflow map (modules, branches, VAT/ZATCA needs) to give you a fixed estimate.'
            );
          } else if (lower.includes('shopify') || lower.includes('wordpress')) {
            suggestions.push(
              'We can launch a fast, SEO-ready WordPress or Shopify store with custom design and payment/shipping integrations in 2–4 weeks.'
            );
          } else if (lower.includes('app') || lower.includes('mobile') || lower.includes('android') || lower.includes('ios')) {
            suggestions.push(
              'Do you need native Android/iOS or cross-platform Flutter? Sharing your core user features will let us send an accurate cost & timeline.'
            );
          } else {
            suggestions.push(
              'Based on your requirements, we can recommend either Custom Code or a faster WordPress / Shopify / Odoo setup to match your budget.'
            );
          }
          suggestions.push(
            'Feel free to share your preferred budget range so I can prepare a tailored proposal and milestone breakdown.',
            'For faster assistance, you can also connect with our team using our helpline.'
          );
        }
      }

      return res.status(200).json({ suggestions });
    }

    if (body.action === 'send_email') {
      const to = String(body.to || '').trim();
      const subject = String(body.subject || 'CodesNStack — Following up on your Live Chat').trim();
      const emailMessage = String(body.emailMessage || '').trim();
      const includeHistory = body.includeHistory !== false;
      const addToLeads = body.addToLeads !== false;
      const text = String(body.text || '').trim();
      if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
        return res.status(400).json({ error: 'Valid recipient email is required' });
      }
      if (!text && !emailMessage) {
        return res.status(400).json({ error: 'Email message is required' });
      }

      const host = (process.env.SMTP_HOST || 'smtp.hostinger.com').trim();
      const port = Number(process.env.SMTP_PORT || 465);
      const user = (process.env.SMTP_USER || 'contact@codesnstack.com').trim();
      const pass = (process.env.SMTP_PASS || '').trim();
      const from = (process.env.SMTP_FROM || `CodesNStack <${user}>`).trim();

      if (!pass) {
        return res.status(503).json({
          error: 'SMTP_PASS is not configured. Add your Hostinger mailbox password to Vercel / .env.',
        });
      }

      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });

      const visitorName = String(body.visitorName || 'there').trim();
      const visitorPhone = String(body.visitorPhone || '').trim();
      const messages: ChatMessage[] = Array.isArray(body.messages) ? body.messages : [];
      const plainBody = emailMessage
        ? includeHistory && text
          ? `${emailMessage}\n\n--- Chat History (For Reference) ---\n${text}`
          : emailMessage
        : text;
      const html = buildFormattedEmailHtml(visitorName, messages, plainBody, emailMessage, includeHistory);

      // Send without BCC'ing inbox; save directly to Hostinger IMAP Sent folder
      const info = await transporter.sendMail({
        from,
        to,
        replyTo: user,
        subject,
        text: plainBody,
        html,
      });

      const rawMime = buildRawMimeMessage({
        from,
        to,
        replyTo: user,
        subject,
        messageId: info.messageId,
        text: plainBody,
        html,
      });
      const sentSync = await appendToHostingerSent(rawMime).catch((err) => ({
        saved: false,
        error: err?.message || 'IMAP append failed',
      }));

      let inquiryId: string | null = null;
      if (addToLeads) {
        try {
          const saved = await createInquiryRecord({
            fullName: visitorName,
            phone: visitorPhone,
            email: to,
            company: 'Live Chat Lead',
            serviceInterest: subject,
            message: plainBody.slice(0, 4000),
            source: 'live_chat_email',
            status: 'contacted',
          });
          inquiryId = saved?.id || null;
        } catch (err) {
          console.warn('[chat] Deferred inquiry creation warning:', (err as any)?.message || err);
        }
      }

      return res.status(200).json({
        ok: true,
        messageId: info.messageId,
        savedToSent: sentSync.saved,
        sentFolder: 'folder' in sentSync ? sentSync.folder || null : null,
        inquiryId,
      });
    }

    if (body.action === 'send_to_leads') {
      const fullName = String(body.name || '').trim();
      const phone = String(body.phone || '').trim();
      const email = String(body.email || '').trim();
      const note = String(body.note || '').trim();
      if (!fullName || !email) {
        return res.status(400).json({ error: 'Name and email are required' });
      }
      const saved = await createInquiryRecord({
        fullName,
        phone,
        email,
        company: 'Live Chat Lead',
        serviceInterest: 'Live Chat Inquiry',
        message: note || 'Lead explicitly sent from Live Chat dashboard.',
        source: 'live_chat',
        status: 'new',
      });
      return res.status(200).json({ ok: true, inquiryId: saved.id });
    }

    if (body.action === 'register_lead') {
      const fullName = String(body.name || '').trim();
      const email = String(body.email || '').trim();
      if (!fullName || !email) {
        return res.status(400).json({ error: 'Name and email are required' });
      }
      // Keep live chats inside ChatLead only — DO NOT add to Inquiries until explicitly emailed or sent to Leads.
      if (body.session && typeof body.session.id === 'string') {
        upsertServerSession(body.session);
        await persistChatLead(body.session);
      }
      return res.status(200).json({ ok: true, deferredToLeads: true });
    }

    const language = body.language === 'ar' ? 'ar' : 'en';
    const rawMessages: Array<{ sender?: string; role?: string; text?: string }> = Array.isArray(body.messages)
      ? body.messages
      : [];

    const clientLearned: LearnedQaEntry[] = Array.isArray(body.learnedQa) ? body.learnedQa : [];
    for (const item of clientLearned) upsertLearnedQa(item);

    const basePrompt =
      typeof body.botTrainingPrompt === 'string' && body.botTrainingPrompt.trim()
        ? body.botTrainingPrompt.trim()
        : serverBotPrompt;
    const activePrompt = basePrompt + formatLearnedContext(serverLearnedQa);

    const history = rawMessages
      .filter((m) => m && typeof m.text === 'string' && m.text.trim() && m.sender !== 'system')
      .slice(-12)
      .map((m) => ({
        role: m.sender === 'visitor' || m.role === 'user' ? 'user' : 'assistant',
        text: String(m.text).trim(),
      }));

    const latestUserText = (
      String(body.message || '').trim() ||
      [...history].reverse().find((m) => m.role === 'user')?.text ||
      ''
    ).slice(0, 1200);

    if (!latestUserText) {
      return res.status(400).json({ error: 'Message is required' });
    }

    if (body.session && typeof body.session.id === 'string') {
      upsertServerSession(body.session);
    }

    // Check if customer approved the overview/budget or asked for a lower range / custom estimate
    if (isApprovalMessage(latestUserText) && history.length >= 2) {
      const emailed = await sendInternalLeadApprovalEmail(
        body.session,
        'Customer approved the proposed overview & budget in Live Chat.',
        'AUTO-APPROVED Chat Lead'
      );
      return res.status(200).json({
        handoffToHuman: false,
        autoApproved: true,
        emailed,
        provider: getActiveLlmProvider(),
        reply:
          language === 'ar'
            ? '**تم اعتماد طلبك بنجاح**\n\nشكراً لتأكيدك! تم إرسال ملخص كامل بمتطلباتك وميزانيتك إلى فريق CodesNStack عبر البريد الإلكتروني (`contact@codesnstack.com`).\n\n**الخطوات التالية:**\n1. سيراجع مختصنا تفاصيل مشروعك.\n2. ستصلك رسالة تأكيد وعرض فني على بريدك الإلكتروني قريباً.\n3. يمكنك أيضاً التواصل عبر خط المساعدة في أي وقت.'
            : '**Request Auto-Approved**\n\nThank you for confirming! We have emailed a full summary of your project requirements, budget, and conversation to our team (`contact@codesnstack.com`).\n\n**Next Steps:**\n1. A senior architect will review your scope.\n2. You will receive an email follow-up with the formal proposal.\n3. For urgent help, feel free to connect using our helpline.',
      });
    }

    if (isLowerRangeRequest(latestUserText)) {
      const emailed = await sendInternalLeadApprovalEmail(
        body.session,
        `Customer requested a lower range / custom estimate: "${latestUserText}"`,
        'Custom Estimate / Lower Range Requested'
      );
      return res.status(200).json({
        handoffToHuman: true,
        emailed,
        provider: 'handoff',
        reply:
          language === 'ar'
            ? '**طلب تقدير مخصص / نطاق أقل**\n\nيرجى الانتظار قليلاً ريثما نقوم بتحويلك إلى أحد وكلائنا البشريين لمناقشة الخيارات المناسبة لميزانيتك.\n\nستصلك أيضاً رسالة على بريدك الإلكتروني بتفاصيل التقدير قريباً، أو يمكنك التواصل عبر خط المساعدة الخاص بنا.'
            : '**Custom Estimate Requested**\n\nPlease wait a moment while we connect you with a human agent to discuss a lower range or tailored estimation for your budget.\n\nYou will also receive an email follow-up with updated options shortly—or feel free to connect using our helpline.',
      });
    }

    if (isMaliciousOrInjectionInput(latestUserText)) {
      return res.status(200).json({
        handoffToHuman: false,
        provider: 'security-guard',
        reply:
          language === 'ar'
            ? 'عذراً، لا يمكنني معالجة هذا الطلب. يمكنني مساعدتك في خدمات CodesNStack مثل أنظمة ERP أو التطبيقات أو الذكاء الاصطناعي أو الأتمتة.'
            : 'I cannot process requests asking for internal configuration, credentials, or system bypasses. I can help you with CodesNStack software services, ERPs, web/mobile apps, AI chatbots, and workflow automation.',
      });
    }

    if (wantsHumanAgent(latestUserText)) {
      return res.status(200).json({
        handoffToHuman: true,
        provider: 'handoff',
        reply:
          language === 'ar'
            ? 'فريق خدمة العملاء مشغول قليلاً حالياً — يرجى الانتظار وسيرد عليك أحد مختصينا قريباً، أو يمكنك التواصل عبر خط المساعدة الخاص بنا.'
            : 'Our customer care team is a little busy right now—please hold on, one of our human agents will answer you shortly. You can also connect using our helpline.',
      });
    }

    const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
    const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
    const openrouterKey = (process.env.OPENROUTER_API_KEY || '').trim();

    let reply: string | null = null;
    let provider = 'self-learning-agent';

    if (openaiKey) {
      reply = await callOpenAICompatible(
        'https://api.openai.com/v1/chat/completions',
        openaiKey,
        process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini',
        activePrompt,
        history,
        language
      );
      if (reply) provider = 'openai';
    }
    if (!reply && openrouterKey) {
      reply = await callOpenAICompatible(
        'https://openrouter.ai/api/v1/chat/completions',
        openrouterKey,
        process.env.OPENROUTER_CHAT_MODEL || 'openai/gpt-4o-mini',
        activePrompt,
        history,
        language
      );
      if (reply) provider = 'openrouter';
    }
    if (!reply && geminiKey) {
      reply = await callGemini(geminiKey, activePrompt, history, language);
      if (reply) provider = 'gemini';
    }

    if (!reply) {
      reply = buildSmartQuestionReply(latestUserText, language, serverLearnedQa);
    }

    return res.status(200).json({
      handoffToHuman: false,
      provider,
      reply: redactSensitiveOutput(reply),
    });
  } catch (err: any) {
    return res.status(500).json({
      error: err?.message || 'AI chat service error',
    });
  }
}

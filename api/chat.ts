import { createInquiry } from './_lib/inquiriesController.js';

export const DEFAULT_BOT_TRAINING_PROMPT = `You are the official AI Solutions Architect & Client Concierge for CodesNStack.

ABOUT CODESNSTACK:
- Global Digital Engineering Partner serving the USA, UK, Germany, UAE, Oman, and Pakistan (Western, GCC, and South Asian markets).
- Core Custom-Code Services: Custom ERPs (.NET Core, Node.js, Python, React, Next.js, PostgreSQL, MSSQL), Custom Websites & Web Apps, Native Android (Kotlin) & iOS (Swift) and Flutter Mobile Apps, Cloud/DevOps (AWS, Azure, Docker, Kubernetes), and AI / n8n Automation.
- Core Low-Code / Platform Services: WordPress, Shopify, and Odoo ERP implementations, customizations, migrations, and API integrations.
- Direct Contact & WhatsApp: +968 7419 8879 (https://wa.me/96874198879).

INSTRUCTIONS:
1. Answer the user's SPECIFIC question directly, concisely, and accurately—never give generic boilerplate.
2. Tailor technical recommendations (custom code vs. WordPress/Shopify/Odoo, architecture, timeline, compliance like ZATCA/GDPR) to what the user actually asked.
3. Respond in the same language as the user (English or Arabic).
4. If the user asks to speak with a real human agent, specialist, or person, acknowledge warmly and confirm they are being routed to a human specialist (and mention WhatsApp +968 7419 8879 as an instant option).
5. Keep replies focused (2-4 sentences or concise bullet points) and end with a helpful next step.`;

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
  visitorEmail?: string;
  visitorRegion?: string;
  status: 'bot_active' | 'human_requested' | 'human_active' | 'resolved';
  assignedAgent?: string;
  channel: 'web' | 'whatsapp';
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

// In-memory store per warm serverless instance (mirrored with client localStorage)
let serverBotPrompt = DEFAULT_BOT_TRAINING_PROMPT;
const serverSessions = new Map<string, ChatSession>();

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

function wantsHumanAgent(text: string): boolean {
  const lower = text.toLowerCase();
  return HUMAN_INTENT_PATTERNS.some((p) => lower.includes(p));
}

function getActiveLlmProvider(): 'gemini' | 'openai' | 'openrouter' | 'contextual-agent' {
  if ((process.env.GEMINI_API_KEY || '').trim()) return 'gemini';
  if ((process.env.OPENAI_API_KEY || '').trim()) return 'openai';
  if ((process.env.OPENROUTER_API_KEY || '').trim()) return 'openrouter';
  return 'contextual-agent';
}

async function callGemini(
  apiKey: string,
  systemPrompt: string,
  history: Array<{ role: string; text: string }>,
  language: string
): Promise<string | null> {
  const model = process.env.GEMINI_CHAT_MODEL || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const contents = history.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.text }],
  }));

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: `${systemPrompt}\nPreferred language: ${language === 'ar' ? 'Arabic' : 'English'}.` }],
      },
      contents,
      generationConfig: { temperature: 0.4, maxOutputTokens: 350 },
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
  language: string
): Promise<string | null> {
  const messages = [
    {
      role: 'system',
      content: `${systemPrompt}\nPreferred language: ${language === 'ar' ? 'Arabic' : 'English'}.`,
    },
    ...history.map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.text,
    })),
  ];

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.4,
      max_tokens: 350,
    }),
  });
  if (!res.ok) return null;
  const json: any = await res.json();
  return json?.choices?.[0]?.message?.content?.trim() || null;
}

function buildContextualFallback(userText: string, language: string): string {
  const q = userText.trim();
  const lower = q.toLowerCase();
  const detectedTopics: string[] = [];

  if (lower.includes('shopify')) detectedTopics.push('Shopify store architecture & custom apps');
  if (lower.includes('wordpress') || lower.includes('woo')) detectedTopics.push('WordPress / WooCommerce engineering');
  if (lower.includes('odoo')) detectedTopics.push('Odoo ERP modules & integrations');
  if (lower.includes('erp') && !lower.includes('odoo')) detectedTopics.push('Custom ERP (.NET Core / React / PostgreSQL)');
  if (lower.includes('android') || lower.includes('ios') || lower.includes('mobile') || lower.includes('flutter')) {
    detectedTopics.push('Android (Kotlin), iOS (Swift) & Flutter mobile apps');
  }
  if (lower.includes('web') || lower.includes('portal') || lower.includes('react') || lower.includes('next')) {
    detectedTopics.push('Custom Web Apps & Portals');
  }
  if (lower.includes('ai') || lower.includes('bot') || lower.includes('automation') || lower.includes('n8n')) {
    detectedTopics.push('AI Agents & n8n Workflow Automation');
  }

  const topicSummary =
    detectedTopics.length > 0
      ? detectedTopics.join(', ')
      : `your request ("${q.slice(0, 70)}${q.length > 70 ? '...' : ''}")`;

  if (language === 'ar') {
    return `بخصوص استفسارك حول ${topicSummary}: فريق CodesNStack ينفذ هذه الحلول لعملائنا في أمريكا وبريطانيا وألمانيا والإمارات وعُمان وباكستان. شاركنا المتطلبات الأساسية أو الميزانية لنقترح البنية الأنسب، أو اطلب التحدث مع موظف بشري أو راسلنا عبر واتساب (+968 7419 8879).`;
  }

  return `Regarding ${topicSummary}: CodesNStack delivers tailored builds across the USA, UK, Germany, UAE, Oman, and Pakistan. Share your target timeline or integrations (APIs, payments, multi-branch) so I can scope the right architecture—or click "Real Human Agent" / WhatsApp (+968 7419 8879) to speak with a specialist.`;
}

function upsertServerSession(session: ChatSession): void {
  if (!session?.id) return;
  serverSessions.set(session.id, session);
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'GET') {
    const sessions = Array.from(serverSessions.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    return res.status(200).json({
      provider: getActiveLlmProvider(),
      botTrainingPrompt: serverBotPrompt,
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
      if (body.session && typeof body.session.id === 'string') {
        upsertServerSession(body.session);
        return res.status(200).json({ ok: true, session: body.session });
      }
      return res.status(400).json({ error: 'Invalid PUT payload' });
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    if (body.action === 'register_lead') {
      const fullName = String(body.name || '').trim();
      const phone = String(body.phone || '').trim();
      const email = String(body.email || '').trim();
      if (!fullName || !email) {
        return res.status(400).json({ error: 'Name and email are required' });
      }
      const saved = await createInquiry({
        fullName,
        phone,
        email,
        company: 'Live Chat Visitor',
        serviceInterest: 'Live Chat Inquiry',
        message: 'Visitor started a live chat session on CodesNStack.',
        source: 'live_chat',
        status: 'new',
      });
      if (body.session && typeof body.session.id === 'string') {
        upsertServerSession(body.session);
      }
      return res.status(200).json({ ok: true, inquiryId: saved.id });
    }

    const language = body.language === 'ar' ? 'ar' : 'en';
    const rawMessages: Array<{ sender?: string; role?: string; text?: string }> = Array.isArray(body.messages)
      ? body.messages
      : [];

    const activePrompt =
      typeof body.botTrainingPrompt === 'string' && body.botTrainingPrompt.trim()
        ? body.botTrainingPrompt.trim()
        : serverBotPrompt;

    const history = rawMessages
      .filter((m) => m && typeof m.text === 'string' && m.text.trim() && m.sender !== 'system')
      .slice(-12)
      .map((m) => ({
        role: m.sender === 'visitor' || m.role === 'user' ? 'user' : 'assistant',
        text: String(m.text).trim(),
      }));

    const latestUserText =
      String(body.message || '').trim() ||
      [...history].reverse().find((m) => m.role === 'user')?.text ||
      '';

    if (!latestUserText) {
      return res.status(400).json({ error: 'Message is required' });
    }

    if (body.session && typeof body.session.id === 'string') {
      upsertServerSession(body.session);
    }

    if (wantsHumanAgent(latestUserText)) {
      return res.status(200).json({
        handoffToHuman: true,
        provider: 'handoff',
        reply:
          language === 'ar'
            ? 'تم تحويل محادثتك فوراً إلى وكيل بشري حقيقي. سيتواصل معك أحد مختصينا هنا أو عبر واتساب (+968 7419 8879).'
            : 'Transferring you to a real human agent now. A CodesNStack specialist has been notified in our live console, or you can connect immediately on WhatsApp (+968 7419 8879).',
      });
    }

    const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
    const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
    const openrouterKey = (process.env.OPENROUTER_API_KEY || '').trim();

    let reply: string | null = null;
    let provider = 'contextual-agent';

    if (geminiKey) {
      reply = await callGemini(geminiKey, activePrompt, history, language);
      if (reply) provider = 'gemini';
    }
    if (!reply && openaiKey) {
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
        process.env.OPENROUTER_CHAT_MODEL || 'google/gemini-2.5-flash',
        activePrompt,
        history,
        language
      );
      if (reply) provider = 'openrouter';
    }

    if (!reply) {
      reply = buildContextualFallback(latestUserText, language);
    }

    return res.status(200).json({
      handoffToHuman: false,
      provider,
      reply,
    });
  } catch (err: any) {
    return res.status(500).json({
      error: err?.message || 'AI chat service error',
    });
  }
}

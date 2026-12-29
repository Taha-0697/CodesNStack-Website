import crypto from 'node:crypto';
import prisma from './_lib/prisma.js';

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isAuthorized(req: any): boolean {
  const secret = (
    process.env.AI_WEBHOOK_SECRET ||
    process.env.WEBHOOK_SECRET ||
    process.env.N8N_WEBHOOK_SECRET ||
    ''
  ).trim();
  if (!secret) return true;
  const headerSecret = String(req.headers?.['x-webhook-secret'] || '').trim();
  const authHeader = String(req.headers?.authorization || '').trim();
  const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
  return safeEqual(headerSecret, secret) || safeEqual(bearer, secret);
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function runAiCompletion(prompt: string, systemPrompt?: string): Promise<{ provider: string; reply: string } | null> {
  const messages = [
    ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
    { role: 'user', content: prompt.slice(0, 4000) },
  ];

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
      const res = await fetchWithTimeout(p.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${p.key}`,
        },
        body: JSON.stringify({ model: p.model, messages, max_tokens: 700, temperature: 0.5 }),
      });
      if (res.ok) {
        const json = await res.json();
        const reply = String(json?.choices?.[0]?.message?.content || '').trim();
        if (reply) return { provider: p.name, reply };
      }
    } catch {
      // Fall through to next provider
    }
  }

  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (geminiKey) {
    try {
      const model = process.env.GEMINI_CHAT_MODEL || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt }] }],
          generationConfig: { maxOutputTokens: 700, temperature: 0.5 },
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const reply = String(json?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
        if (reply) return { provider: 'gemini', reply };
      }
    } catch {
      // Fall through
    }
  }

  return null;
}

/**
 * AI Webhook endpoint for OpenAI, NVIDIA NIM, OpenRouter, Gemini, n8n AI agents, & callbacks.
 * Endpoint: https://codesnstack.com/api/ai-webhook
 */
export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Webhook-Secret');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      service: 'CodesNStack AI Webhook',
      endpoint: 'https://codesnstack.com/api/ai-webhook',
      providersConfigured: {
        openai: Boolean((process.env.OPENAI_API_KEY || '').trim()),
        nvidia: Boolean((process.env.NVIDIA_API_KEY || process.env.NVDIA_API_KEY || '').trim()),
        openrouter: Boolean((process.env.OPENROUTER_API_KEY || '').trim()),
        gemini: Boolean((process.env.GEMINI_API_KEY || '').trim()),
      },
      actions: ['complete (send { prompt })', 'callback (send { event, result })'],
      secretProtected: Boolean(
        (process.env.AI_WEBHOOK_SECRET || process.env.WEBHOOK_SECRET || '').trim()
      ),
    });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  if (!isAuthorized(req)) {
    return res.status(401).json({ error: 'Invalid or missing AI webhook secret' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const prompt = String(body.prompt || body.message || '').trim();

  // 1. Live AI completion request
  if (prompt) {
    const systemPrompt = body.systemPrompt
      ? String(body.systemPrompt)
      : 'You are the CodesNStack AI Solutions Architect. Provide concise, accurate, business-focused answers.';
    const out = await runAiCompletion(prompt, systemPrompt);
    if (!out) {
      return res.status(503).json({ error: 'No AI provider responded. Check OPENAI/NVIDIA/OPENROUTER/GEMINI keys.' });
    }
    return res.status(200).json({ ok: true, provider: out.provider, reply: out.reply });
  }

  // 2. Async AI job callback / event storage
  const event = String(body.event || body.type || 'ai_callback').trim();
  const sessionId = String(body.sessionId || `ai-wh-${Date.now()}`).trim();
  const summaryText = JSON.stringify(body.result ?? body.data ?? body).slice(0, 1500);

  if (body.store === true) {
    try {
      await (prisma as any).chatLead.create({
        data: {
          id: sessionId,
          visitorName: `AI Event (${event})`,
          status: 'resolved',
          channel: 'ai_webhook',
          lastMessage: summaryText.slice(0, 500),
          messagesJson: JSON.stringify([
            {
              id: `ai-ev-${Date.now()}`,
              sender: 'system',
              senderName: 'AI Webhook',
              text: summaryText,
              timestamp: new Date().toISOString(),
            },
          ]),
        },
      });
    } catch {
      // Non-fatal
    }
  }

  return res.status(200).json({ ok: true, received: true, event });
}

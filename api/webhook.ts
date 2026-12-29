import crypto from 'node:crypto';
import { createInquiryRecord } from './_lib/inquiriesController.js';
import prisma from './_lib/prisma.js';
import metaWebhookHandler from './_lib/metaWebhookHandler.js';
import googleWebhookHandler from './_lib/googleWebhookHandler.js';
import aiWebhookHandler from './_lib/aiWebhookHandler.js';
import whatsappWebhookHandler from './_lib/whatsappWebhookHandler.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

function readRawBody(req: any): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer | string) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isAuthorized(req: any): boolean {
  const secret = (process.env.WEBHOOK_SECRET || process.env.N8N_WEBHOOK_SECRET || '').trim();
  if (!secret) return true;
  const headerSecret = String(req.headers?.['x-webhook-secret'] || '').trim();
  const authHeader = String(req.headers?.authorization || '').trim();
  const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
  return safeEqual(headerSecret, secret) || safeEqual(bearer, secret);
}

/**
 * Consolidated Webhook Router (1 Vercel Serverless Function serving all 5 webhook URLs):
 *   - /api/meta-webhook     -> ?provider=meta
 *   - /api/whatsapp-webhook -> ?provider=whatsapp
 *   - /api/google-webhook   -> ?provider=google
 *   - /api/ai-webhook       -> ?provider=ai
 *   - /api/webhook          -> universal webhook
 */
export default async function handler(req: any, res: any) {
  const provider = String(req.query?.provider || '').trim().toLowerCase();

  // Preserve exact raw bytes for HMAC-SHA256 verification on Meta / WhatsApp
  if (provider === 'meta') return metaWebhookHandler(req, res);
  if (provider === 'whatsapp') return whatsappWebhookHandler(req, res);

  // Parse JSON body once for Google, AI, and Universal webhooks
  if (req.method === 'POST' && req.body === undefined) {
    try {
      const raw = await readRawBody(req);
      req.body = JSON.parse(raw || '{}');
    } catch {
      return res.status(400).json({ error: 'Invalid JSON payload' });
    }
  }

  if (provider === 'google') return googleWebhookHandler(req, res);
  if (provider === 'ai') return aiWebhookHandler(req, res);

  // Universal webhook handler
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Webhook-Secret');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'GET') {
    const mode = String(req.query?.['hub.mode'] || '').trim();
    const token = String(req.query?.['hub.verify_token'] || '').trim();
    const challenge = String(req.query?.['hub.challenge'] || '').trim();
    if (mode === 'subscribe' && challenge) {
      const expected = (process.env.META_VERIFY_TOKEN || process.env.WHATSAPP_VERIFY_TOKEN || '').trim();
      if (expected && safeEqual(token, expected)) {
        res.setHeader('Content-Type', 'text/plain');
        return res.status(200).send(challenge);
      }
      return res.status(403).json({ error: 'Invalid verify token' });
    }

    return res.status(200).json({
      ok: true,
      service: 'CodesNStack Universal Webhook Hub',
      endpoints: {
        universal: 'https://codesnstack.com/api/webhook',
        meta: 'https://codesnstack.com/api/meta-webhook',
        whatsapp: 'https://codesnstack.com/api/whatsapp-webhook',
        google: 'https://codesnstack.com/api/google-webhook',
        ai: 'https://codesnstack.com/api/ai-webhook',
      },
      events: ['ping', 'lead', 'inquiry', 'chat', 'custom'],
      secretProtected: Boolean((process.env.WEBHOOK_SECRET || process.env.N8N_WEBHOOK_SECRET || '').trim()),
    });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  if (!isAuthorized(req)) {
    return res.status(401).json({ error: 'Invalid or missing webhook secret' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const event = String(body.event || body.type || 'custom').trim().toLowerCase();
  const data = body.data && typeof body.data === 'object' ? body.data : body;

  if (event === 'ping' || event === 'test') {
    return res.status(200).json({ ok: true, pong: true, timestamp: new Date().toISOString() });
  }

  if (event === 'lead' || event === 'inquiry') {
    const fullName = String(data.name || data.fullName || '').trim();
    const email = String(data.email || '').trim();
    if (!fullName || !email) {
      return res.status(400).json({ error: 'name and email are required for lead/inquiry events' });
    }
    const saved = await createInquiryRecord({
      fullName,
      email,
      phone: String(data.phone || '').trim(),
      company: String(data.company || 'External Webhook').trim(),
      serviceInterest: String(data.service || data.serviceInterest || 'General Inquiry').trim(),
      message: String(data.message || data.note || 'Received via universal webhook.').trim(),
      source: String(data.source || 'webhook').trim(),
      status: 'new',
    });
    return res.status(200).json({ ok: true, event, inquiryId: saved.id });
  }

  if (event === 'chat' || event === 'message') {
    const id = String(data.sessionId || `wh-${Date.now()}`).trim();
    const visitorName = String(data.name || 'Webhook Visitor').trim();
    const text = String(data.message || data.text || '').trim();
    if (!text) return res.status(400).json({ error: 'message is required for chat events' });

    const msg = {
      id: `wh-msg-${Date.now()}`,
      sender: 'visitor',
      senderName: visitorName,
      text: text.slice(0, 2000),
      timestamp: new Date().toISOString(),
    };
    await (prisma as any).chatLead.upsert({
      where: { id },
      update: {
        visitorName,
        visitorEmail: data.email ? String(data.email).trim() : undefined,
        visitorPhone: data.phone ? String(data.phone).trim() : undefined,
        lastMessage: msg.text,
      },
      create: {
        id,
        visitorName,
        visitorEmail: data.email ? String(data.email).trim() : null,
        visitorPhone: data.phone ? String(data.phone).trim() : null,
        status: 'bot_active',
        channel: String(data.channel || 'webhook'),
        lastMessage: msg.text,
        messagesJson: JSON.stringify([msg]),
      },
    });
    return res.status(200).json({ ok: true, event, sessionId: id });
  }

  const n8nUrl = (process.env.N8N_WEBHOOK_URL || '').trim();
  if (n8nUrl) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      await fetch(n8nUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event, data, receivedAt: new Date().toISOString() }),
        signal: controller.signal,
      });
      clearTimeout(timer);
    } catch {
      // Non-blocking forward
    }
  }

  return res.status(200).json({ ok: true, received: true, event });
}

import crypto from 'node:crypto';
import prisma from './_lib/prisma.js';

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

function verifyMetaSignature(req: any, rawBody: string): boolean {
  const appSecret = (process.env.META_APP_SECRET || '').trim();
  if (!appSecret) return true;
  const header = String(req.headers?.['x-hub-signature-256'] || '').trim();
  if (!header.startsWith('sha256=')) return false;
  const expected = `sha256=${crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex')}`;
  return safeEqual(header, expected);
}

async function appendChannelEvent(
  id: string,
  channel: 'facebook' | 'instagram' | 'whatsapp',
  visitorName: string,
  text: string
): Promise<void> {
  const nowIso = new Date().toISOString();
  const msg = {
    id: `${channel}-${Date.now()}`,
    sender: 'visitor',
    senderName: visitorName,
    text: text.slice(0, 2000),
    timestamp: nowIso,
  };
  try {
    const existing = await (prisma as any).chatLead.findUnique({ where: { id } });
    let history: any[] = [];
    if (existing?.messagesJson) {
      try {
        const parsed = JSON.parse(existing.messagesJson);
        if (Array.isArray(parsed)) history = parsed;
      } catch {
        history = [];
      }
    }
    const merged = [...history, msg].slice(-100);
    await (prisma as any).chatLead.upsert({
      where: { id },
      update: {
        visitorName: visitorName || existing?.visitorName || id,
        channel,
        lastMessage: msg.text,
        messagesJson: JSON.stringify(merged),
      },
      create: {
        id,
        visitorName,
        status: 'bot_active',
        channel,
        lastMessage: msg.text,
        messagesJson: JSON.stringify(merged),
      },
    });
  } catch (err) {
    console.warn('[meta-webhook] DB store skipped:', (err as any)?.message || err);
  }
}

async function forwardToN8n(payload: any): Promise<void> {
  const url = (process.env.N8N_WEBHOOK_URL || '').trim();
  if (!url) return;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.N8N_WEBHOOK_SECRET
          ? { 'X-Webhook-Secret': process.env.N8N_WEBHOOK_SECRET }
          : {}),
      },
      body: JSON.stringify({ source: 'meta-webhook', receivedAt: new Date().toISOString(), payload }),
      signal: controller.signal,
    });
    clearTimeout(timer);
  } catch {
    // Non-blocking forward
  }
}

/**
 * Unified Meta Webhook for Facebook Page, Instagram, Lead Ads, Messenger & WhatsApp.
 * Endpoint: https://codesnstack.com/api/meta-webhook
 */
export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'GET') {
    const mode = String(req.query?.['hub.mode'] || '').trim();
    const token = String(req.query?.['hub.verify_token'] || '').trim();
    const challenge = String(req.query?.['hub.challenge'] || '').trim();

    if (mode === 'subscribe' && challenge) {
      const expected = (
        process.env.META_VERIFY_TOKEN ||
        process.env.WHATSAPP_VERIFY_TOKEN ||
        ''
      ).trim();
      if (expected && safeEqual(token, expected)) {
        res.setHeader('Content-Type', 'text/plain');
        return res.status(200).send(challenge);
      }
      return res.status(403).json({ error: 'Invalid Meta verify token' });
    }

    return res.status(200).json({
      ok: true,
      service: 'CodesNStack Unified Meta Webhook',
      supports: ['whatsapp_business_account', 'page (Facebook / Lead Ads / Messenger)', 'instagram'],
      verifyTokenConfigured: Boolean(
        (process.env.META_VERIFY_TOKEN || process.env.WHATSAPP_VERIFY_TOKEN || '').trim()
      ),
      appSecretConfigured: Boolean((process.env.META_APP_SECRET || '').trim()),
    });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  let rawBody = '';
  let body: any = {};
  try {
    if (Buffer.isBuffer(req.body)) rawBody = req.body.toString('utf8');
    else if (typeof req.body === 'string') rawBody = req.body;
    else if (req.body && typeof req.body === 'object') rawBody = JSON.stringify(req.body);
    else rawBody = await readRawBody(req);
    body = JSON.parse(rawBody || '{}');
  } catch {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }

  if (!verifyMetaSignature(req, rawBody)) {
    return res.status(401).json({ error: 'Invalid X-Hub-Signature-256 signature' });
  }

  const obj = String(body?.object || '').toLowerCase();
  let processed = 0;

  for (const entry of Array.isArray(body?.entry) ? body.entry : []) {
    // Messenger / Instagram DM events (entry.messaging)
    for (const m of Array.isArray(entry?.messaging) ? entry.messaging : []) {
      const senderId = String(m?.sender?.id || '').trim();
      const text = String(m?.message?.text || '').trim();
      if (!senderId || !text) continue;
      const channel = obj === 'instagram' ? 'instagram' : 'facebook';
      await appendChannelEvent(`${channel}-${senderId}`, channel, `${channel.toUpperCase()} ${senderId}`, text);
      processed += 1;
    }

    // Feed, comments, leadgen, and WhatsApp events (entry.changes)
    for (const change of Array.isArray(entry?.changes) ? entry.changes : []) {
      const field = String(change?.field || '');
      const val = change?.value;
      if (!val) continue;

      if (obj === 'whatsapp_business_account') {
        const msg = Array.isArray(val.messages) ? val.messages[0] : null;
        if (msg?.from) {
          const from = String(msg.from).replace(/[^\d]/g, '');
          const text = String(msg?.text?.body || `[${msg?.type || 'message'}]`).trim();
          await appendChannelEvent(`wa-${from}`, 'whatsapp', `WhatsApp +${from}`, text);
          processed += 1;
        }
      } else if (obj === 'instagram') {
        const sender = String(val?.from?.username || val?.from?.id || 'ig-user');
        const text = String(val?.text || val?.message || `[instagram ${field}]`).trim();
        await appendChannelEvent(`ig-${sender}`, 'instagram', `@${sender}`, text);
        processed += 1;
      } else if (obj === 'page') {
        if (field === 'leadgen') {
          const leadId = String(val?.leadgen_id || Date.now());
          await appendChannelEvent(`fb-lead-${leadId}`, 'facebook', `FB Lead ${leadId}`, `New Lead Ad submission (form ${val?.form_id || 'unknown'})`);
          processed += 1;
        } else if (val?.message) {
          const from = String(val?.from?.name || val?.from?.id || 'fb-user');
          await appendChannelEvent(`fb-${val?.from?.id || from}`, 'facebook', from, String(val.message));
          processed += 1;
        }
      }
    }
  }

  await forwardToN8n(body);
  return res.status(200).json({ ok: true, object: obj || 'unknown', processed });
}

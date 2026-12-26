import crypto from 'crypto';
import { withCodesNStackAiPersona } from '../lib/ai-marketing-persona.mjs';
import prisma from './_lib/prisma.js';
import { sendWhatsAppMessage } from './_lib/whatsapp.js';

interface StoredMessage {
  id: string;
  sender: 'visitor' | 'bot' | 'agent' | 'system';
  senderName: string;
  text: string;
  timestamp: string;
  whatsappMessageId?: string;
  deliveryStatus?: string;
}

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

function verifySignature(req: any, rawBody: string): boolean {
  const appSecret = (process.env.META_APP_SECRET || '').trim();
  if (!appSecret) return true; // Skip check until META_APP_SECRET is configured
  const header = String(req.headers?.['x-hub-signature-256'] || '').trim();
  if (!header.startsWith('sha256=')) return false;
  const expected = `sha256=${crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex')}`;
  return safeEqual(header, expected);
}

function extractMessageText(msg: any): string {
  const type = String(msg?.type || 'unknown');
  if (type === 'text') return String(msg?.text?.body || '').trim();
  if (type === 'button') return String(msg?.button?.text || '[button reply]').trim();
  if (type === 'interactive') {
    return String(
      msg?.interactive?.button_reply?.title ||
        msg?.interactive?.list_reply?.title ||
        '[interactive reply]'
    ).trim();
  }
  if (type === 'image') return String(msg?.image?.caption || '[image received]').trim();
  if (type === 'document') return String(msg?.document?.caption || `[document: ${msg?.document?.filename || 'file'}]`).trim();
  if (type === 'audio' || type === 'voice') return '[voice/audio message received]';
  if (type === 'video') return String(msg?.video?.caption || '[video received]').trim();
  if (type === 'location') {
    const loc = msg?.location;
    return `[location: ${loc?.name || `${loc?.latitude},${loc?.longitude}`}]`;
  }
  return `[${type} message received]`;
}

async function generateQuickAiReply(text: string): Promise<string> {
  const systemPrompt = withCodesNStackAiPersona(
    'You are the official AI Solutions Architect & Senior Client Concierge for CodesNStack. ' +
      'Keep replies concise (2-4 sentences), strategic, and business-focused. ' +
      'Services: Custom ERPs, SaaS, Web & Mobile Apps (React, Next.js, .NET Core, Laravel, Kotlin, Swift/Flutter), ' +
      'WordPress, Shopify, Odoo, AI Chatbots & LLM integrations, Cloud & Server Management. ' +
      'Never write source code or share raw phone numbers/emails. Invite visitors to connect with our team for estimates.',
    'whatsapp-concierge'
  );

  const openAiKey = (process.env.OPENAI_API_KEY || '').trim();
  const openRouterKey = (process.env.OPENROUTER_API_KEY || '').trim();
  const endpoint = openAiKey
    ? 'https://api.openai.com/v1/chat/completions'
    : 'https://openrouter.ai/api/v1/chat/completions';
  const apiKey = openAiKey || openRouterKey;
  const model = openAiKey
    ? process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini'
    : process.env.OPENROUTER_CHAT_MODEL || 'openai/gpt-4o-mini';

  if (apiKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: text.slice(0, 1200) },
          ],
          max_tokens: 280,
          temperature: 0.4,
        }),
        signal: controller.signal,
      });
      if (res.ok) {
        const data = await res.json();
        const reply = String(data?.choices?.[0]?.message?.content || '').trim();
        if (reply) return reply;
      }
    } catch {
      // Fall through to concise fallback
    } finally {
      clearTimeout(timer);
    }
  }

  return (
    'Thank you for reaching out to CodesNStack! We received your message and our solutions team can help with ' +
    'Custom ERPs, Web & Mobile Apps, WordPress/Shopify/Odoo, and AI integrations. ' +
    'Please share your goal and target timeline, and a specialist will follow up shortly.'
  );
}

async function isDuplicateMessage(fromDigits: string, waMsgId: string): Promise<boolean> {
  if (!waMsgId) return false;
  try {
    const existing = await (prisma as any).chatLead.findUnique({ where: { id: `wa-${fromDigits}` } });
    if (!existing?.messagesJson) return false;
    const messages = JSON.parse(existing.messagesJson) as StoredMessage[];
    return Array.isArray(messages) && messages.some((m) => m.whatsappMessageId === waMsgId);
  } catch {
    return false;
  }
}

async function appendChatMessages(
  fromDigits: string,
  profileName: string,
  newMessages: StoredMessage[]
): Promise<void> {
  const id = `wa-${fromDigits}`;
  const lastMsg = newMessages[newMessages.length - 1]?.text || null;
  try {
    const existing = await (prisma as any).chatLead.findUnique({ where: { id } });
    let history: StoredMessage[] = [];
    if (existing?.messagesJson) {
      try {
        const parsed = JSON.parse(existing.messagesJson);
        if (Array.isArray(parsed)) history = parsed;
      } catch {
        history = [];
      }
    }
    const merged = [...history, ...newMessages].slice(-100);
    await (prisma as any).chatLead.upsert({
      where: { id },
      update: {
        visitorName: profileName || existing?.visitorName || `WhatsApp +${fromDigits}`,
        visitorPhone: `+${fromDigits}`,
        status: existing?.status || 'bot_active',
        channel: 'whatsapp',
        lastMessage: lastMsg,
        messagesJson: JSON.stringify(merged),
      },
      create: {
        id,
        visitorName: profileName || `WhatsApp +${fromDigits}`,
        visitorPhone: `+${fromDigits}`,
        status: 'bot_active',
        channel: 'whatsapp',
        lastMessage: lastMsg,
        messagesJson: JSON.stringify(merged),
      },
    });
  } catch (err) {
    console.warn('[whatsapp-webhook] DB upsert skipped:', (err as any)?.message || err);
  }
}

async function recordStatusUpdate(statusObj: any): Promise<void> {
  const recipientId = String(statusObj?.recipient_id || '').replace(/[^\d]/g, '');
  const waMsgId = String(statusObj?.id || '').trim();
  const state = String(statusObj?.status || '').trim();
  const errCode = statusObj?.errors?.[0]?.code;
  const errTitle = statusObj?.errors?.[0]?.title;

  console.info(
    `[whatsapp-webhook] status=${state} to=+${recipientId} id=${waMsgId}` +
      (errCode ? ` error=${errCode}:${errTitle || ''}` : '')
  );

  if (!recipientId || !waMsgId || !state) return;

  try {
    const leadId = `wa-${recipientId}`;
    const existing = await (prisma as any).chatLead.findUnique({ where: { id: leadId } });
    if (!existing?.messagesJson) return;
    const messages = JSON.parse(existing.messagesJson) as StoredMessage[];
    if (!Array.isArray(messages)) return;

    let changed = false;
    const updated = messages.map((m) => {
      if (m.whatsappMessageId === waMsgId) {
        changed = true;
        return { ...m, deliveryStatus: errCode ? `${state} (${errCode})` : state };
      }
      return m;
    });

    if (changed) {
      await (prisma as any).chatLead.update({
        where: { id: leadId },
        data: { messagesJson: JSON.stringify(updated) },
      });
    }
  } catch (err) {
    console.warn('[whatsapp-webhook] Status update DB skipped:', (err as any)?.message || err);
  }
}

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // 1. Meta Webhook Verification Handshake (GET)
  if (req.method === 'GET') {
    const mode = String(req.query?.['hub.mode'] || '').trim();
    const token = String(req.query?.['hub.verify_token'] || '').trim();
    const challenge = String(req.query?.['hub.challenge'] || '').trim();

    if (mode === 'subscribe' && challenge) {
      const expected = (
        process.env.WHATSAPP_VERIFY_TOKEN ||
        process.env.META_VERIFY_TOKEN ||
        ''
      ).trim();

      if (expected && safeEqual(token, expected)) {
        res.setHeader('Content-Type', 'text/plain');
        return res.status(200).send(challenge);
      }
      return res.status(403).json({ error: 'Invalid webhook verify token' });
    }

    return res.status(200).json({
      ok: true,
      service: 'CodesNStack WhatsApp Webhook',
      verifyTokenConfigured: Boolean(
        (process.env.WHATSAPP_VERIFY_TOKEN || process.env.META_VERIFY_TOKEN || '').trim()
      ),
      appSecretConfigured: Boolean((process.env.META_APP_SECRET || '').trim()),
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // 2. Read raw bytes & verify X-Hub-Signature-256 (when META_APP_SECRET is set)
  let rawBody = '';
  let body: any = {};
  try {
    if (Buffer.isBuffer(req.body)) {
      rawBody = req.body.toString('utf8');
    } else if (typeof req.body === 'string') {
      rawBody = req.body;
    } else if (req.body && typeof req.body === 'object') {
      rawBody = JSON.stringify(req.body);
    } else {
      rawBody = await readRawBody(req);
    }
    body = JSON.parse(rawBody || '{}');
  } catch {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }

  if (!verifySignature(req, rawBody)) {
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }

  if (body?.object !== 'whatsapp_business_account') {
    return res.status(200).json({ ok: true, ignored: true });
  }

  const adminDigits = String(process.env.WHATSAPP_ADMIN_NUMBER || '96874198879').replace(/[^\d]/g, '');
  let processedMessages = 0;
  let processedStatuses = 0;

  for (const entry of Array.isArray(body?.entry) ? body.entry : []) {
    for (const change of Array.isArray(entry?.changes) ? entry.changes : []) {
      const value = change?.value;
      if (!value) continue;

      const contacts = Array.isArray(value.contacts) ? value.contacts : [];

      // Incoming messages (deduplicated against retries)
      for (const msg of Array.isArray(value.messages) ? value.messages : []) {
        const fromDigits = String(msg?.from || '').replace(/[^\d]/g, '');
        if (!fromDigits) continue;
        const waMsgId = String(msg?.id || '').trim();
        if (await isDuplicateMessage(fromDigits, waMsgId)) {
          continue;
        }
        processedMessages++;

        const incomingText = extractMessageText(msg);
        const contact = contacts.find((c: any) => String(c?.wa_id || '').replace(/[^\d]/g, '') === fromDigits);
        const profileName = String(contact?.profile?.name || '').trim();
        const lower = incomingText.toLowerCase();

        let replyText = '';
        if (fromDigits === adminDigits && lower === 'approve') {
          replyText =
            'Approved ✅ Your CodesNStack SEO update approval has been logged. Trigger the deployment workflow or apply the latest docs/seo-daily-report.md changes.';
        } else if (fromDigits === adminDigits && lower.startsWith('changes:')) {
          const notes = incomingText.slice(8).trim();
          replyText = `Changes noted ✏️ Regenerating SEO recommendations with: "${notes}". Reply APPROVE when ready.`;
        } else {
          replyText = await generateQuickAiReply(incomingText);
        }

        const sendResult = await sendWhatsAppMessage(fromDigits, replyText);
        const nowIso = new Date().toISOString();
        const toStore: StoredMessage[] = [
          {
            id: `wa-in-${Date.now()}-${processedMessages}`,
            sender: 'visitor',
            senderName: profileName || `+${fromDigits}`,
            text: incomingText,
            timestamp: nowIso,
            whatsappMessageId: String(msg?.id || '').trim() || undefined,
          },
          {
            id: `wa-out-${Date.now()}-${processedMessages}`,
            sender: 'bot',
            senderName: 'CodesNStack AI',
            text: replyText,
            timestamp: new Date().toISOString(),
            whatsappMessageId: sendResult.messageId,
          },
        ];

        await appendChatMessages(fromDigits, profileName, toStore);
      }

      // Outgoing message status updates (sent, delivered, read, failed)
      for (const statusObj of Array.isArray(value.statuses) ? value.statuses : []) {
        processedStatuses++;
        await recordStatusUpdate(statusObj);
      }
    }
  }

  return res.status(200).json({
    ok: true,
    processed: { messages: processedMessages, statuses: processedStatuses },
  });
}

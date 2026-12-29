import crypto from 'node:crypto';
import { createInquiryRecord } from './_lib/inquiriesController.js';
import prisma from './_lib/prisma.js';

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isAuthorized(req: any): boolean {
  const secret = (
    process.env.GOOGLE_WEBHOOK_SECRET ||
    process.env.WEBHOOK_SECRET ||
    process.env.N8N_WEBHOOK_SECRET ||
    ''
  ).trim();
  if (!secret) return true;
  const headerSecret = String(req.headers?.['x-webhook-secret'] || '').trim();
  const googleKey = String(req.body?.google_key || '').trim();
  const authHeader = String(req.headers?.authorization || '').trim();
  const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
  return (
    safeEqual(headerSecret, secret) ||
    safeEqual(googleKey, secret) ||
    safeEqual(bearer, secret)
  );
}

function decodePubSubData(body: any): any {
  const encoded = body?.message?.data;
  if (!encoded || typeof encoded !== 'string') return null;
  try {
    return JSON.parse(Buffer.from(encoded, 'base64').toString('utf8'));
  } catch {
    return { raw: Buffer.from(encoded, 'base64').toString('utf8') };
  }
}

/**
 * Google Webhook endpoint for:
 * - Google Ads Lead Form extensions (`user_column_data` + `google_key`)
 * - Google Business Profile / Reviews Pub/Sub push notifications
 * - Google Forms / Apps Script / Workspace automations
 * Endpoint: https://codesnstack.com/api/google-webhook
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
      service: 'CodesNStack Google Webhook',
      endpoint: 'https://codesnstack.com/api/google-webhook',
      supports: [
        'google_ads_lead_form',
        'google_business_profile_pubsub',
        'google_forms_apps_script',
        'google_search_console_alerts',
      ],
      secretProtected: Boolean(
        (process.env.GOOGLE_WEBHOOK_SECRET || process.env.WEBHOOK_SECRET || '').trim()
      ),
    });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  if (!isAuthorized(req)) {
    return res.status(401).json({ error: 'Invalid or missing Google webhook secret' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};

  // 1. Google Ads Lead Form webhook payload
  if (Array.isArray(body.user_column_data)) {
    const colMap: Record<string, string> = {};
    for (const col of body.user_column_data) {
      const k = String(col?.column_id || col?.column_name || '').toLowerCase();
      colMap[k] = String(col?.string_value || '').trim();
    }
    const fullName = colMap.full_name || `${colMap.first_name || ''} ${colMap.last_name || ''}`.trim() || 'Google Ads Lead';
    const email = colMap.email || colMap.user_email || '';
    const phone = colMap.phone_number || colMap.user_phone || '';
    if (email) {
      const saved = await createInquiryRecord({
        fullName,
        email,
        phone,
        company: colMap.company_name || 'Google Ads Lead Form',
        serviceInterest: String(body.campaign_id ? `Google Ads #${body.campaign_id}` : 'Google Ads Inquiry'),
        message: JSON.stringify(colMap),
        source: 'google_ads',
        status: 'new',
      });
      return res.status(200).json({ ok: true, type: 'google_ads_lead', inquiryId: saved.id });
    }
    return res.status(200).json({ ok: true, type: 'google_ads_lead', skipped: 'missing email' });
  }

  // 2. Google Cloud Pub/Sub push notification (GBP reviews, Workspace, GSC, etc.)
  if (body?.message?.data) {
    const decoded = decodePubSubData(body);
    const id = `google-pubsub-${Date.now()}`;
    try {
      await (prisma as any).chatLead.create({
        data: {
          id,
          visitorName: 'Google Notification',
          status: 'resolved',
          channel: 'google',
          lastMessage: JSON.stringify(decoded).slice(0, 500),
          messagesJson: JSON.stringify([
            {
              id: `gp-${Date.now()}`,
              sender: 'system',
              senderName: 'Google Pub/Sub',
              text: JSON.stringify(decoded).slice(0, 2000),
              timestamp: new Date().toISOString(),
            },
          ]),
        },
      });
    } catch {
      // Non-fatal
    }
    return res.status(200).json({ ok: true, type: 'google_pubsub', received: true });
  }

  // 3. Google Forms / Apps Script lead submission
  const fullName = String(body.name || body.fullName || '').trim();
  const email = String(body.email || '').trim();
  if (fullName && email) {
    const saved = await createInquiryRecord({
      fullName,
      email,
      phone: String(body.phone || '').trim(),
      company: String(body.company || 'Google Form').trim(),
      serviceInterest: String(body.service || 'Google Form Inquiry').trim(),
      message: String(body.message || body.details || '').trim(),
      source: 'google_form',
      status: 'new',
    });
    return res.status(200).json({ ok: true, type: 'google_form', inquiryId: saved.id });
  }

  return res.status(200).json({ ok: true, type: 'google_event', received: true });
}

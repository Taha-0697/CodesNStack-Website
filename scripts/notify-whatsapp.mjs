import 'dotenv/config';

/**
 * Reusable WhatsApp Cloud API alert sender for GitHub Actions workflows.
 * Uses WHATSAPP_ACCESS_TOKEN (or falls back to META_SYSTEM_USER_TOKEN),
 * WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_ADMIN_NUMBER.
 */
const token = (process.env.WHATSAPP_ACCESS_TOKEN || process.env.META_SYSTEM_USER_TOKEN || '').trim();
const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
const rawAdmin = (process.env.WHATSAPP_ADMIN_NUMBER || '96874198879').replace(/[^\d]/g, '');
const graphVersion = (process.env.META_GRAPH_VERSION || 'v20.0').trim();

const title = (process.env.ALERT_TITLE || 'CodesNStack Workflow Alert').trim();
const details = (process.env.ALERT_DETAILS || 'A scheduled workflow encountered an issue.').trim();
const runUrl = (process.env.ALERT_URL || '').trim();

if (!token || !phoneNumberId || !rawAdmin) {
  console.warn('[notify-whatsapp] Skipped: missing WhatsApp token, phoneNumberId, or admin number.');
  process.exit(0);
}

const bodyText = [
  `ALERT: ${title}`,
  `Time (UTC): ${new Date().toISOString()}`,
  details,
  runUrl ? `Logs: ${runUrl}` : '',
]
  .filter(Boolean)
  .join('\n')
  .slice(0, 3500);

const controller = new AbortController();
const timer = setTimeout(() => controller.abort(), 10000);

try {
  const res = await fetch(
    `https://graph.facebook.com/${encodeURIComponent(graphVersion)}/${encodeURIComponent(phoneNumberId)}/messages`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: `+${rawAdmin}`,
        type: 'text',
        text: { body: bodyText },
      }),
      signal: controller.signal,
    }
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.warn(`[notify-whatsapp] HTTP ${res.status}: ${errText.slice(0, 200)}`);
  } else {
    console.log(`[notify-whatsapp] Alert sent (HTTP ${res.status}).`);
  }
} catch (err) {
  console.warn('[notify-whatsapp] Failed:', err?.message || err);
} finally {
  clearTimeout(timer);
}

/**
 * Minimal Meta WhatsApp Cloud API sender.
 * Requires env vars:
 *   WHATSAPP_ACCESS_TOKEN
 *   WHATSAPP_PHONE_NUMBER_ID
 *   WHATSAPP_ADMIN_NUMBER (e.g. 96874198879)
 */
export async function sendWhatsAppMessage(
  to: string,
  text: string
): Promise<{ sent: boolean; skipped?: boolean; error?: string }> {
  const token = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const recipient = String(to || process.env.WHATSAPP_ADMIN_NUMBER || '').replace(/[^\d]/g, '');

  if (!token || !phoneNumberId || !recipient) {
    return { sent: false, skipped: true };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(
      `https://graph.facebook.com/v20.0/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: recipient,
          type: 'text',
          text: { body: text.slice(0, 3500) },
        }),
        signal: controller.signal,
      }
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return { sent: false, error: `HTTP ${res.status}: ${errText.slice(0, 160)}` };
    }
    return { sent: true };
  } catch (err: any) {
    return { sent: false, error: err?.message || 'WhatsApp request failed' };
  } finally {
    clearTimeout(timer);
  }
}

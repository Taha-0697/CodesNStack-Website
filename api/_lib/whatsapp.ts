/**
 * Minimal Meta WhatsApp Cloud API client.
 * Uses WHATSAPP_ACCESS_TOKEN or falls back to META_SYSTEM_USER_TOKEN.
 * Requires:
 *   WHATSAPP_PHONE_NUMBER_ID
 *   WHATSAPP_ADMIN_NUMBER (e.g. +96874198879 or 96874198879)
 */
function normalizeRecipient(raw: string): string {
  const digits = String(raw || '').replace(/[^\d]/g, '');
  return digits ? `+${digits}` : '';
}

function getWhatsAppConfig() {
  const token = (process.env.WHATSAPP_ACCESS_TOKEN || process.env.META_SYSTEM_USER_TOKEN || '').trim();
  const graphVersion = (process.env.META_GRAPH_VERSION || 'v20.0').trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  return { token, graphVersion, phoneNumberId };
}

export async function sendWhatsAppMessage(
  to: string,
  text: string
): Promise<{ sent: boolean; messageId?: string; skipped?: boolean; error?: string }> {
  const { token, graphVersion, phoneNumberId } = getWhatsAppConfig();
  const recipient = normalizeRecipient(to || process.env.WHATSAPP_ADMIN_NUMBER || '');

  if (!token || !phoneNumberId || !recipient) {
    return { sent: false, skipped: true };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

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
    const data = await res.json().catch(() => ({}));
    const messageId = data?.messages?.[0]?.id ? String(data.messages[0].id) : undefined;
    return { sent: true, messageId };
  } catch (err: any) {
    return { sent: false, error: err?.message || 'WhatsApp request failed' };
  } finally {
    clearTimeout(timer);
  }
}

export async function getWhatsAppPhoneStatus(): Promise<{
  configured: boolean;
  status?: string;
  id?: string;
  error?: string;
}> {
  const { token, graphVersion, phoneNumberId } = getWhatsAppConfig();
  if (!token || !phoneNumberId) {
    return { configured: false };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(
      `https://graph.facebook.com/${encodeURIComponent(graphVersion)}/${encodeURIComponent(phoneNumberId)}?fields=status`,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        configured: true,
        error: `HTTP ${res.status}: ${JSON.stringify(data).slice(0, 160)}`,
      };
    }
    return {
      configured: true,
      id: data?.id,
      status: data?.status,
    };
  } catch (err: any) {
    return {
      configured: true,
      error: err?.message || 'WhatsApp status check failed',
    };
  } finally {
    clearTimeout(timer);
  }
}

export type N8nEventType =
  | 'inquiry.created'
  | 'inquiry.status_updated'
  | 'lead.followup_due'
  | 'marketing.post_published'
  | 'seo.audit_requested';

export interface N8nWebhookPayload<T = Record<string, unknown>> {
  event: N8nEventType;
  source: 'codesnstack-website';
  timestamp: string;
  data: T;
}

const DEFAULT_TIMEOUT_MS = 4000;

/**
 * Resolve the target n8n webhook URL for a given event.
 * Supports event-specific overrides (e.g., N8N_INQUIRY_WEBHOOK_URL) or a single
 * global N8N_WEBHOOK_URL.
 */
function resolveWebhookUrl(event: N8nEventType): string {
  const env = process.env;
  if (
    event === 'inquiry.created' ||
    event === 'inquiry.status_updated' ||
    event === 'lead.followup_due'
  ) {
    return (env.N8N_INQUIRY_WEBHOOK_URL || env.N8N_WEBHOOK_URL || '').trim();
  }
  if (event === 'marketing.post_published') {
    return (env.N8N_MARKETING_WEBHOOK_URL || env.N8N_WEBHOOK_URL || '').trim();
  }
  if (event === 'seo.audit_requested') {
    return (env.N8N_SEO_WEBHOOK_URL || env.N8N_WEBHOOK_URL || '').trim();
  }
  return (env.N8N_WEBHOOK_URL || '').trim();
}

function isAllowedWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Dispatch an event payload to n8n without blocking or failing the caller.
 * Returns { sent, skipped, status, error } for observability/logging.
 */
export async function emitN8nEvent<T = Record<string, unknown>>(
  event: N8nEventType,
  data: T
): Promise<{ sent: boolean; skipped?: boolean; status?: number; error?: string }> {
  const webhookUrl = resolveWebhookUrl(event);
  if (!webhookUrl) {
    return { sent: false, skipped: true };
  }

  if (!isAllowedWebhookUrl(webhookUrl)) {
    console.warn(`[n8n] Invalid webhook URL configured for ${event}; skipping.`);
    return { sent: false, skipped: true, error: 'Invalid webhook URL protocol' };
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'CodesNStack-Website/1.0',
  };

  const apiKey = (process.env.N8N_API_KEY || '').trim();
  if (apiKey) {
    headers['X-N8N-API-KEY'] = apiKey;
  }

  const secret = (process.env.N8N_WEBHOOK_SECRET || '').trim();
  if (secret) {
    headers['X-Webhook-Secret'] = secret;
  }

  const payload: N8nWebhookPayload<T> = {
    event,
    source: 'codesnstack-website',
    timestamp: new Date().toISOString(),
    data,
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!res.ok) {
      console.warn(`[n8n] ${event} webhook returned HTTP ${res.status}`);
    }
    return { sent: res.ok, status: res.status };
  } catch (err: any) {
    const message = err?.name === 'AbortError' ? 'Webhook timeout' : err?.message || 'Webhook error';
    console.warn(`[n8n] ${event} webhook dispatch failed: ${message}`);
    return { sent: false, error: message };
  } finally {
    clearTimeout(timer);
  }
}

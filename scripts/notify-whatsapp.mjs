import 'dotenv/config';
import fs from 'node:fs';

/**
 * WhatsApp business-initiated reports require an explicitly configured,
 * approved template and a recipient who has opted in. Never fall back to
 * free-form text outside WhatsApp's customer-service window.
 */
const token = (process.env.WHATSAPP_ACCESS_TOKEN || process.env.META_SYSTEM_USER_TOKEN || '').trim();
const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
const rawAdmin = (process.env.WHATSAPP_ADMIN_NUMBER || '').replace(/[^\d]/g, '');
const graphVersion = (process.env.META_GRAPH_VERSION || 'v27.0').trim();
const title = (process.env.ALERT_TITLE || 'CodesNStack Workflow Alert').trim();
const templateName = (process.env.WHATSAPP_REPORT_TEMPLATE_NAME || '').trim();
const language = (process.env.WHATSAPP_REPORT_TEMPLATE_LANGUAGE || 'en').trim();
const runUrl = (process.env.ALERT_URL || '').trim();
const reportPath = (process.env.ALERT_REPORT_PATH || '').trim();
const strictUnconfigured = String(process.env.WHATSAPP_STRICT_CONFIG || '').toLowerCase() === 'true';

function summarizeReport() {
  if (!reportPath || !fs.existsSync(reportPath)) {
    return (process.env.ALERT_DETAILS || 'Report unavailable; inspect the workflow run.').trim();
  }
  try {
    const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
    if (report.publishResults) {
      return `Theme: ${report.theme || 'not generated'}. Post/video status: Facebook ${report.publishResults.facebook?.status || 'not run'}/${report.publishResults.facebook?.video?.status || 'not run'}; Instagram ${report.publishResults.instagram?.status || 'not run'}/${report.publishResults.instagram?.video?.status || 'not run'}; LinkedIn ${report.publishResults.linkedin?.status || 'not run'}/${report.publishResults.linkedin?.video?.status || 'not run'}.`;
    }
    if (report.results) {
      return Object.entries(report.results)
        .map(([source, result]) => `${source}: ${result.synced ? 'synced' : 'not synced'} (${result.importedCount || 0} imported) — ${result.message || 'no details'}`)
        .join('; ')
        .slice(0, 900);
    }
    const gsc = report.searchConsole;
    if (gsc) {
      const state = gsc.status === 'configured'
        ? `average position global ${gsc.global?.averagePosition ?? 'unavailable'}, Oman ${gsc.oman?.averagePosition ?? 'unavailable'}`
        : gsc.message;
      return `Sitemap URLs: ${report.totalUrls ?? 'n/a'}; healthy: ${report.healthyCount ?? 'n/a'}; Search Console: ${state}.`;
    }
    return (process.env.ALERT_DETAILS || 'Report created; see the attached workflow artifact.').trim();
  } catch {
    return 'Report could not be parsed; inspect the workflow run.';
  }
}

function skipOrFail(message) {
  console.warn(`[notify-whatsapp] ${message}`);
  process.exit(strictUnconfigured ? 1 : 0);
}

const bodyText = [title, summarizeReport(), runUrl ? `Run: ${runUrl}` : '']
  .filter(Boolean)
  .join(' | ')
  .replace(/\s+/g, ' ')
  .trim()
  .slice(0, 900);

if (!token || !phoneNumberId || !rawAdmin) {
  skipOrFail('Not sent: configure WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_ADMIN_NUMBER in Actions secrets.');
}
if (!templateName) {
  skipOrFail('Not sent: configure an approved WHATSAPP_REPORT_TEMPLATE_NAME Actions variable; free-form business-initiated text is intentionally disabled.');
}
if (String(process.env.WHATSAPP_ADMIN_OPTED_IN || '').toLowerCase() !== 'true') {
  skipOrFail('Not sent: confirm the admin recipient opted in, then set WHATSAPP_ADMIN_OPTED_IN=true.');
}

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
        to: rawAdmin,
        type: 'template',
        template: {
          name: templateName,
          language: { code: language },
          components: [{ type: 'body', parameters: [{ type: 'text', text: bodyText }] }],
        },
      }),
      signal: controller.signal,
    }
  );
  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    const code = payload?.error?.code ? ` (provider code ${payload.error.code})` : '';
    console.error(`[notify-whatsapp] Provider rejected template message: HTTP ${res.status}${code}. No delivery is claimed.`);
    process.exitCode = 1;
  } else {
    console.log(`[notify-whatsapp] Template request accepted (HTTP ${res.status}); provider delivery is not guaranteed.`);
  }
} catch (err) {
  console.error(`[notify-whatsapp] Request failed (${err?.name || 'network error'}); no delivery is claimed.`);
  process.exitCode = 1;
} finally {
  clearTimeout(timer);
}
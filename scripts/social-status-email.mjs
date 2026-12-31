import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const jsonPath = path.join(root, 'docs', 'social-daily-posts.json');
const platforms = ['facebook', 'instagram', 'linkedin'];

let data = {};
try {
  if (fs.existsSync(jsonPath)) {
    data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  }
} catch {
  data = {};
}

const results = data.publishResults || {};
const pending = [];
const posted = [];

for (const p of platforms) {
  const status = String(results[p]?.status || 'pending').toLowerCase();
  const reason = String(results[p]?.reason || '').trim();
  if (status === 'published') {
    posted.push(`${p.toUpperCase()}: published (${results[p]?.id || 'ok'})`);
  } else {
    pending.push(`${p.toUpperCase()}: ${status}${reason ? ` — ${reason}` : ''}`);
  }
}

// Compute age in minutes from runKey timestamp (YYYYMMDDTHHMMSS...)
let ageMinutes = 0;
const tsMatch = String(data.runKey || '').match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/);
if (tsMatch) {
  const [, y, mo, d, h, mi, s] = tsMatch;
  const createdMs = Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s));
  ageMinutes = Math.max(0, Math.round((Date.now() - createdMs) / 60000));
}

const allPosted = pending.length === 0 && posted.length === platforms.length;
const overdue = !allPosted && ageMinutes >= 15;
const tag = allPosted ? '[ALL POSTED]' : overdue ? '[PENDING POSTING >15m]' : '[PENDING POSTING]';

const aiAttempts = Array.isArray(data.aiAttempts) ? data.aiAttempts : [];
const aiSummary = aiAttempts.length
  ? aiAttempts.map((a) => `${a.provider}:${a.model} -> ${a.ok ? 'OK' : `FAIL (${a.reason})`}`)
  : [`${data.provider || 'unknown'}`];

const videoEntries = Object.entries(data.videoResults || {});
const videoSummary = videoEntries.length
  ? videoEntries.map(([k, v]) => `${k}: ${v?.generated ? `${v.file} (${v.source})` : v?.source || 'skipped'}`)
  : ['(none)'];

const subject = `${tag} CodesNStack Social Media Campaign Report (${data.date || new Date().toISOString().slice(0, 10)})`;
const body = [
  `Status: ${tag}`,
  `Theme: ${data.theme || 'Daily Campaign'}`,
  `Active AI Model: ${data.provider || 'unknown'}`,
  `Post Age: ${ageMinutes} min`,
  '',
  '--- POSTED ---',
  ...(posted.length ? posted : ['(none)']),
  '',
  '--- PENDING / FAILED ---',
  ...(pending.length ? pending : ['(none — all platforms posted!)']),
  '',
  '--- VIDEOS GENERATED ---',
  ...videoSummary,
  '',
  '--- AI MODEL FAILOVER AUDIT ---',
  ...aiSummary,
  '',
  'Attached: docs/social-daily-report.pdf & docs/social-daily-posts.json',
].join('\n');

console.log(`[social-status-email] ${subject}`);

execFileSync(process.execPath, [path.join(root, 'scripts', 'send-report-email.mjs')], {
  stdio: 'inherit',
  env: {
    ...process.env,
    REPORT_SUBJECT: subject,
    REPORT_BODY: body,
    REPORT_ATTACHMENTS: 'docs/social-daily-report.pdf,docs/social-daily-posts.json',
  },
});

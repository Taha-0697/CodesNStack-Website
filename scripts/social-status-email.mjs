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

const autoPublishPlatforms = ['facebook', 'instagram', 'linkedin'];

const results = data.publishResults || {};
const pending = [];
const posted = [];
const draftOnly = [];

function buildPostUrl(platform, result) {
  const id = String(result?.id || '').trim();
  if (!id) return '';
  if (platform === 'facebook') {
    const parts = id.split('_');
    return parts.length === 2
      ? `https://www.facebook.com/${parts[0]}/posts/${parts[1]}`
      : `https://www.facebook.com/${id}`;
  }
  if (platform === 'linkedin') {
    return `https://www.linkedin.com/feed/update/${id}/`;
  }
  if (platform === 'instagram') {
    return String(result?.permalink || 'https://www.instagram.com/codesnstack.ai/');
  }
  return '';
}

for (const p of platforms) {
  const status = String(results[p]?.status || 'pending').toLowerCase();
  const reason = String(results[p]?.reason || '').trim();
  if (status === 'published') {
    const url = buildPostUrl(p, results[p]);
    posted.push(`${p.toUpperCase()} post: published (${results[p]?.id || 'ok'})${url ? `\n  Link: ${url}` : ''}`);
  } else if (status === 'draft_only') {
    draftOnly.push(`${p.toUpperCase()}: draft-only; no publishing request was made.`);
  } else {
    pending.push(
      `${p.toUpperCase()} post: ${status}\n  Reason: ${reason || 'No error reason returned by API'}`
    );
  }
  const videoStatus = String(results[p]?.video?.status || 'not_run').toLowerCase();
  if (videoStatus === 'published') {
    posted.push(`${p.toUpperCase()} video: published (${results[p]?.video?.id || 'ok'})`);
  } else if (videoStatus !== 'not_run' && videoStatus !== 'draft_only') {
    pending.push(
      `${p.toUpperCase()} video: ${videoStatus}\n  Reason: ${results[p]?.video?.reason || 'No error reason returned by API'}`
    );
  } else if (videoStatus === 'draft_only') {
    draftOnly.push(`${p.toUpperCase()} video: draft-only; no publishing request was made.`);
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

const allPosted = autoPublishPlatforms.every(
  (p) =>
    String(results[p]?.status || '').toLowerCase() === 'published' &&
    String(results[p]?.video?.status || '').toLowerCase() === 'published'
);
const overdue = !allPosted && ageMinutes >= 15;
const shortMap = { facebook: 'FB', instagram: 'IG', linkedin: 'LI' };
const postedShort = autoPublishPlatforms
  .filter((p) =>
    String(results[p]?.status || '').toLowerCase() === 'published' &&
    String(results[p]?.video?.status || '').toLowerCase() === 'published'
  )
  .map((p) => shortMap[p]);
const pendingShort = autoPublishPlatforms
  .filter((p) =>
    String(results[p]?.status || '').toLowerCase() !== 'published' ||
    String(results[p]?.video?.status || '').toLowerCase() !== 'published'
  )
  .map((p) => shortMap[p]);
const tag = allPosted
  ? '[ALL POSTS + VIDEOS PUBLISHED]'
  : overdue
    ? `[PENDING POSTING >15m: ${pendingShort.join(',')}]`
    : postedShort.length > 0
      ? `[PARTIAL: ${postedShort.join(',')} OK | ${pendingShort.join(',')} PENDING]`
      : '[PENDING POSTING]';

const aiAttempts = Array.isArray(data.aiAttempts) ? data.aiAttempts : [];
const aiSummary = aiAttempts.length
  ? aiAttempts.map((a) => `${a.provider}:${a.model} -> ${a.ok ? 'OK' : `FAIL (${a.reason})`}`)
  : [`${data.provider || 'unknown'}`];

const videoEntries = Object.entries(data.videoResults || {});
const videoSummary = videoEntries.length
  ? videoEntries.map(([k, v]) =>
      `${k}: ${v?.generated ? `${v.file} (${v.durationSeconds}s, ${v.audio})` : v?.source || 'skipped'}`
    )
  : ['(none)'];
if (data.videoAsset) {
  videoSummary.push(`Social MP4: ${data.videoAsset.status || 'unknown'} — ${data.videoAsset.file || 'file unavailable'}`);
}
const storyEpisode = data.storyEpisode;
const availableAttachments = [
  'docs/social-daily-report.pdf',
  'docs/social-daily-posts.json',
].filter((file) => fs.existsSync(path.join(root, file)));

const subject = `${tag} CodesNStack Social Media Campaign Report (${data.date || new Date().toISOString().slice(0, 10)})`;
const body = [
  `Status: ${tag}`,
  `Theme: ${data.theme || 'Daily Campaign'}`,
  `Active AI Model: ${data.provider || 'unknown'}`,
  `Post Age: ${ageMinutes} min`,
  `Workflow run: ${process.env.GITHUB_SERVER_URL || 'https://github.com'}/${process.env.GITHUB_REPOSITORY || 'Taha-0697/CodesNStack-Website'}/actions/runs/${process.env.GITHUB_RUN_ID || ''}`,
  '',
  '--- STORY EPISODE ---',
  storyEpisode
    ? `${storyEpisode.seriesTitle} — episode ${storyEpisode.episodeNumber}/${storyEpisode.episodeCount}: ${storyEpisode.episodeTitle}\n${storyEpisode.storyFile}`
    : '(no new narrated episode was saved)',
  '',
  '--- POSTED ---',
  ...(posted.length ? posted : ['(none)']),
  '',
  '--- PENDING / FAILED ---',
  ...(pending.length ? pending : ['(none)']),
  '',
  '--- DRAFT ONLY ---',
  ...(draftOnly.length ? draftOnly : ['(none)']),
  '',
  '--- VIDEOS GENERATED ---',
  ...videoSummary,
  '',
  '--- AI MODEL FAILOVER AUDIT ---',
  ...aiSummary,
  '',
  `Available attachments: ${availableAttachments.length ? availableAttachments.join(', ') : 'none — the workflow artifact may still contain generated files'}`,
].join('\n');

console.log(`[social-status-email] ${subject}`);

execFileSync(process.execPath, [path.join(root, 'scripts', 'send-report-email.mjs')], {
  stdio: 'inherit',
  env: {
    ...process.env,
    REPORT_SUBJECT: subject,
    REPORT_BODY: body,
    REPORT_ATTACHMENTS: availableAttachments.join(','),
  },
});

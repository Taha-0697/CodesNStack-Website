import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

function escapeHtml(raw) {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function generateVideoReportPdf({ reportDir, storyReport, qaReport }) {
  const storyMdPath = path.join(reportDir, 'story-and-captions.md');
  const storyMarkdown = fs.existsSync(storyMdPath) ? fs.readFileSync(storyMdPath, 'utf8') : '';
  const pdfPath = path.join(reportDir, 'video-report.pdf');

  const videoRows = (qaReport.videos || [])
    .map(
      (v) => `<tr>
        <td><strong>${escapeHtml(v.label)}</strong></td>
        <td>${v.ok ? '<span class="pass">PASS</span>' : '<span class="fail">FAIL</span>'}</td>
        <td>${escapeHtml(v.resolution || '—')}</td>
        <td>${escapeHtml(v.videoCodec || '—')} / ${escapeHtml(v.audioCodec || '—')}</td>
        <td>${v.durationSeconds ?? '—'}s</td>
        <td>${v.sizeKB ?? '—'} KB</td>
        <td><code>${escapeHtml(v.file)}</code></td>
      </tr>`
    )
    .join('');

  const srtRows = (qaReport.captions || [])
    .map(
      (c) => `<tr>
        <td><strong>${escapeHtml(c.label)}</strong></td>
        <td>${c.ok ? '<span class="pass">PASS</span>' : '<span class="fail">FAIL</span>'}</td>
        <td>${c.cues ?? 0} cues</td>
        <td><code>${escapeHtml(c.file)}</code></td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html><html><head><meta charset="utf-8" /><style>
    body { font-family: 'Segoe UI', Inter, Arial, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #fff; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #0284c7; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { font-size: 26px; font-weight: 900; color: #0f172a; } .brand span { color: #06b6d4; }
    .badge { padding: 6px 14px; border-radius: 999px; font-size: 12px; font-weight: 800; color: #fff; background: ${qaReport.passed ? '#059669' : '#dc2626'}; }
    h1 { font-size: 22px; margin: 0 0 6px; }
    h2 { font-size: 15px; margin: 22px 0 8px; color: #0369a1; text-transform: uppercase; letter-spacing: 0.06em; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
    .meta { font-size: 12px; color: #475569; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 14px; }
    th, td { border: 1px solid #cbd5e1; padding: 7px 8px; text-align: left; }
    th { background: #f1f5f9; font-weight: 800; }
    code { font-size: 9.5px; color: #334155; word-break: break-all; }
    .pass { color: #059669; font-weight: 800; } .fail { color: #dc2626; font-weight: 800; }
    pre { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; font-size: 10.5px; white-space: pre-wrap; line-height: 1.45; }
    .footer { margin-top: 24px; font-size: 10px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 10px; }
  </style></head><body>
    <div class="header">
      <div><div class="brand">Codes<span>N</span>Stack</div><div class="meta">Automated Story Video &amp; QA Report</div></div>
      <div class="badge">${qaReport.passed ? 'QA PASSED' : 'QA FAILED'}</div>
    </div>
    <h1>${escapeHtml(storyReport.storyTitle || storyReport.title || 'Story Video Report')}</h1>
    <div class="meta">
      <strong>Market:</strong> ${escapeHtml(storyReport.market || 'Global')} &nbsp;|&nbsp;
      <strong>Format:</strong> 1:1 (1080×1080) H.264/AAC &nbsp;|&nbsp;
      <strong>Generated:</strong> ${escapeHtml(qaReport.checkedAt)}
    </div>
    <h2>1. Attached Video Assets &amp; Pixel-Perfect QA</h2>
    <table><thead><tr><th>Asset</th><th>Status</th><th>Resolution</th><th>Codecs</th><th>Duration</th><th>Size</th><th>File Path</th></tr></thead><tbody>${videoRows}</tbody></table>
    <h2>2. Synchronized Subtitles (.srt)</h2>
    <table><thead><tr><th>Asset</th><th>Status</th><th>Cues</th><th>File Path</th></tr></thead><tbody>${srtRows}</tbody></table>
    <h2>3. Full Story, Captions &amp; Hashtags</h2>
    <pre>${escapeHtml(storyMarkdown || 'See accompanying story-and-captions.md file.')}</pre>
    <div class="footer">CodesNStack Software Services • https://codesnstack.com • +968-7419-8879 • contact@codesnstack.com • IG @codesnstack.ai • FB /CodesNStack</div>
  </body></html>`;

  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    await page.pdf({ path: pdfPath, format: 'A4', printBackground: true, margin: { top: '16mm', right: '14mm', bottom: '16mm', left: '14mm' } });
  } finally {
    await browser.close();
  }
  return pdfPath;
}

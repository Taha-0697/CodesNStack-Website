import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';

const host = (process.env.SMTP_HOST || 'smtp.hostinger.com').trim();
const port = Number(process.env.SMTP_PORT || 465);
const user = (process.env.SMTP_USER || 'contact@codesnstack.com').trim();
const pass = (process.env.SMTP_PASS || '').trim();
const from = (process.env.SMTP_FROM || `CodesNStack <${user}>`).trim();
const to = (process.env.REPORT_TO_EMAIL || 'info@codesnstack.com').trim();

const subject = (process.env.REPORT_SUBJECT || `CodesNStack Scheduled Report (${new Date().toISOString().slice(0, 10)})`).trim();
const bodyText = (process.env.REPORT_BODY || 'Attached is the latest scheduled report from CodesNStack automation.').trim();
const attachmentPaths = (process.env.REPORT_ATTACHMENTS || '')
  .split(',')
  .map((p) => p.trim())
  .filter(Boolean)
  .filter((p) => fs.existsSync(p))
  .map((p) => ({ filename: path.basename(p), path: p }));

if (!pass) {
  console.error('[send-report-email] Not sent: SMTP_PASS is not configured in Actions secrets.');
  process.exit(1);
}

const html = `<!doctype html>
<html>
<body style="margin:0;padding:24px;background:#f1f5f9;font-family:Inter,Segoe UI,Arial,sans-serif;color:#0f172a;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
    <div style="background:linear-gradient(135deg,#060913,#1e1b4b,#0284c7);padding:20px 24px;color:#ffffff;">
      <div style="font-size:18px;font-weight:800;">CodesNStack</div>
      <div style="font-size:11px;opacity:0.9;margin-top:2px;">Automated Operations &amp; SEO Report</div>
    </div>
    <div style="padding:24px;">
      <h2 style="margin:0 0 10px;font-size:16px;color:#0f172a;">${subject.replace(/</g, '&lt;')}</h2>
      <p style="margin:0 0 14px;font-size:13px;color:#334155;white-space:pre-line;line-height:1.6;">${bodyText.replace(/</g, '&lt;')}</p>
      <p style="margin:0;font-size:12px;color:#64748b;">
        Attached files: <strong>${attachmentPaths.length ? attachmentPaths.map((a) => a.filename).join(', ') : 'None'}</strong>
      </p>
      <div style="margin-top:18px;padding-top:12px;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;">
        <a href="https://codesnstack.com" style="color:#4f46e5;font-weight:700;">codesnstack.com</a> • © ${new Date().getUTCFullYear()} CodesNStack
      </div>
    </div>
  </div>
</body>
</html>`;

const transporter = nodemailer.createTransport({
  host,
  port,
  secure: port === 465,
  auth: { user, pass },
});

try {
  const info = await transporter.sendMail({
    from,
    to,
    replyTo: user,
    subject,
    text: bodyText,
    html,
    attachments: attachmentPaths,
  });
  console.log(`[send-report-email] Sent "${subject}" to ${to} (${attachmentPaths.length} attachment(s), id=${info.messageId})`);
} catch (err) {
  console.error('[send-report-email] Failed to send report email:', err?.message || err);
  process.exitCode = 1;
}

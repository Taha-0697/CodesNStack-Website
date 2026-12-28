import fs from 'node:fs';
import path from 'node:path';

const LOGO_SVG = `<svg width="42" height="42" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="cnsGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#4F46E5"/>
      <stop offset="100%" stop-color="#06B6D4"/>
    </linearGradient>
  </defs>
  <rect width="40" height="40" rx="11" fill="url(#cnsGrad)"/>
  <path d="M20 9L31 15L20 21L9 15L20 9Z" fill="white" fill-opacity="0.98"/>
  <path d="M9 20.2L20 26.2L31 20.2" stroke="white" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.9"/>
  <path d="M9 25.6L20 31.6L31 25.6" stroke="white" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.65"/>
</svg>`;

const SOCIAL_LINKS = [
  {
    name: 'LinkedIn',
    url: 'https://www.linkedin.com/company/codesnstack',
    bg: '#0A66C2',
    svg: `<svg width="15" height="15" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg"><path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.08 8.22C14.27 8.22 13.38 9.21 12.92 9.94V8.5H9.56C9.6 9.48 9.56 19.5 9.56 19.5H12.92V13.36C12.92 13.02 12.95 12.69 13.05 12.45C13.32 11.78 13.94 11.09 14.98 11.09C16.34 11.09 17.06 12.12 17.06 13.63V19.5H20.44V13.02Z"/></svg>`,
  },
  {
    name: 'Facebook',
    url: 'https://www.facebook.com/CodesNStack',
    bg: '#1877F2',
    svg: `<svg width="15" height="15" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg"><path d="M13.5 21V12.79H16.25L16.66 9.59H13.5V7.55C13.5 6.62 13.76 5.99 15.09 5.99H16.78V3.13C16.49 3.09 15.48 3 14.31 3C11.86 3 10.18 4.49 10.18 7.24V9.59H7.42V12.79H10.18V21H13.5Z"/></svg>`,
  },
  {
    name: 'Instagram',
    url: 'https://www.instagram.com/codesnstack.ai/',
    bg: 'linear-gradient(135deg,#F58529,#DD2A7B,#8134AF)',
    svg: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="white" stroke="none"/></svg>`,
  },
  {
    name: 'Website',
    url: 'https://codesnstack.com',
    bg: 'linear-gradient(135deg,#4F46E5,#06B6D4)',
    svg: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>`,
  },
];

function escapeHtml(raw) {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function stripMarkdownBasic(raw) {
  return String(raw || '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/`(.*?)`/g, '$1')
    .replace(/^#+\s*/gm, '')
    .trim();
}

const COLOR_PALETTES = [
  { accentA: '#4F46E5', accentB: '#0EA5E9', accentC: '#10B981', glowA: 'rgba(79,70,229,0.48)', glowB: 'rgba(14,165,233,0.36)' },
  { accentA: '#8B5CF6', accentB: '#EC4899', accentC: '#06B6D4', glowA: 'rgba(139,92,246,0.48)', glowB: 'rgba(236,72,153,0.35)' },
  { accentA: '#2563EB', accentB: '#06B6D4', accentC: '#10B981', glowA: 'rgba(37,99,235,0.48)', glowB: 'rgba(16,185,129,0.34)' },
  { accentA: '#0EA5E9', accentB: '#14B8A6', accentC: '#6366F1', glowA: 'rgba(14,165,233,0.46)', glowB: 'rgba(20,184,166,0.35)' },
  { accentA: '#F59E0B', accentB: '#EC4899', accentC: '#6366F1', glowA: 'rgba(245,158,11,0.34)', glowB: 'rgba(236,72,153,0.34)' },
  { accentA: '#10B981', accentB: '#06B6D4', accentC: '#4F46E5', glowA: 'rgba(16,185,129,0.42)', glowB: 'rgba(6,182,212,0.36)' },
];

const PLATFORM_DIMENSIONS = {
  linkedin: { width: 1200, height: 627, defaultOffset: 0 },
  instagram: { width: 1080, height: 1080, defaultOffset: 1 },
  facebook: { width: 1200, height: 630, defaultOffset: 2 },
};

function pickPalette(platform, seedText = '') {
  const dim = PLATFORM_DIMENSIONS[platform] || PLATFORM_DIMENSIONS.linkedin;
  const hash = Array.from(String(seedText || platform)).reduce(
    (acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0,
    dim.defaultOffset
  );
  return COLOR_PALETTES[Math.abs(hash + dim.defaultOffset) % COLOR_PALETTES.length];
}

function renderSocialIconRow(compact = false) {
  return SOCIAL_LINKS.map(
    (s) => `<a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:6px;text-decoration:none;padding:${compact ? '5px 10px' : '6px 12px'};border-radius:999px;background:rgba(15,23,42,0.88);border:1px solid rgba(148,163,184,0.28);color:#F8FAFC;font-size:${compact ? '11px' : '12px'};font-weight:700;">
      <span style="display:inline-flex;align-items:center;justify-content:center;width:${compact ? '22px' : '24px'};height:${compact ? '22px' : '24px'};border-radius:999px;background:${s.bg};">${s.svg}</span>
      <span>${escapeHtml(s.name)}</span>
    </a>`
  ).join('');
}

let sharedBrowser = null;

async function getBrowser() {
  if (sharedBrowser) return sharedBrowser;
  const { chromium } = await import('playwright');
  sharedBrowser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  return sharedBrowser;
}

export async function closeBrandMediaBrowser() {
  if (sharedBrowser) {
    try {
      await sharedBrowser.close();
    } catch {
      // Ignore close error
    }
    sharedBrowser = null;
  }
}

export async function renderBrandedSocialPng({
  platform,
  theme,
  pillar,
  pitchTag,
  ctaLabel,
  highlightMetric,
  highlightLabel,
  badgeLabel,
  keyDataPoints = [],
  date,
  outPath,
}) {
  const dim = PLATFORM_DIMENSIONS[platform] || PLATFORM_DIMENSIONS.linkedin;
  const palette = pickPalette(platform, `${date}-${theme}-${pillar}`);
  const spec = { ...dim, ...palette };
  const isSquare = spec.width === spec.height;
  const points = (Array.isArray(keyDataPoints) ? keyDataPoints : []).slice(0, 3);
  const shortPillar = String(pillar || '').split('(')[0].trim();
  const dynamicBadge = String(badgeLabel || `${platform.toUpperCase()} • ${shortPillar.slice(0, 22)}`).toUpperCase();
  const dynamicPitch = String(pitchTag || shortPillar).toUpperCase();
  const dynamicCta = String(ctaLabel || 'Learn More');
  const dynamicMetric = String(highlightMetric || '').trim();
  const dynamicMetricLabel = String(highlightLabel || '').trim();
  const orbHtml = dynamicMetric
    ? `<div class="orb">
    <div class="orb-num">${escapeHtml(dynamicMetric)}</div>
    <div class="orb-lbl">${escapeHtml(dynamicMetricLabel)}</div>
  </div>`
    : '';

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: ${spec.width}px; height: ${spec.height}px;
    background: #060913; color: #F8FAFC;
    font-family: 'Segoe UI', Inter, Arial, sans-serif;
    overflow: hidden; position: relative;
  }
  .glow-a {
    position: absolute; top: -180px; right: -110px; width: 620px; height: 620px;
    background: radial-gradient(circle, ${spec.glowA} 0%, transparent 68%);
  }
  .glow-b {
    position: absolute; bottom: -210px; left: -120px; width: 640px; height: 640px;
    background: radial-gradient(circle, ${spec.glowB} 0%, transparent 68%);
  }
  .grid {
    position: absolute; inset: 0;
    background-image: linear-gradient(rgba(148,163,184,0.06) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(148,163,184,0.06) 1px, transparent 1px);
    background-size: 44px 44px;
  }
  .orb {
    position: absolute; ${isSquare ? 'top: 180px; right: 44px; width: 164px; height: 164px;' : 'top: 118px; right: 52px; width: 184px; height: 170px;'}
    border-radius: 28px;
    background: linear-gradient(145deg, rgba(255,255,255,0.09), rgba(255,255,255,0.02));
    border: 1px solid rgba(255,255,255,0.16);
    transform: rotate(${(date.length + theme.length) % 2 === 0 ? '10deg' : '-8deg'});
    backdrop-filter: blur(8px);
    box-shadow: 0 24px 60px rgba(0,0,0,0.45);
    display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 6px;
  }
  .orb-num { font-size: ${isSquare ? '26px' : '28px'}; font-weight: 900; background: linear-gradient(90deg, ${spec.accentB}, ${spec.accentC}); -webkit-background-clip: text; color: transparent; text-align: center; padding: 0 10px; line-height: 1.1; }
  .orb-lbl { font-size: 10px; font-weight: 800; letter-spacing: 0.12em; color: #CBD5E1; text-align: center; padding: 0 12px; text-transform: uppercase; }
  .wrap {
    position: relative; z-index: 2; width: 100%; height: 100%;
    padding: ${isSquare ? '56px' : '38px 52px'};
    display: flex; flex-direction: column; justify-content: space-between;
  }
  .header { display: flex; align-items: center; justify-content: space-between; }
  .brand { display: flex; align-items: center; gap: 14px; }
  .brand-name { font-size: ${isSquare ? '28px' : '24px'}; font-weight: 800; letter-spacing: -0.02em; }
  .brand-name span { color: #06B6D4; }
  .brand-sub { font-size: 10px; font-weight: 700; letter-spacing: 0.24em; color: #94A3B8; margin-top: 2px; }
  .badge {
    padding: 8px 16px; border-radius: 999px;
    background: rgba(14,21,38,0.9); border: 1px solid ${spec.accentB};
    color: #F8FAFC; font-size: 11px; font-weight: 800; letter-spacing: 0.1em;
    box-shadow: 0 0 24px ${spec.glowB};
  }
  .pitch-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: ${isSquare ? '20px' : '12px'}; }
  .pitch-pill {
    display: inline-block; padding: 6px 14px; border-radius: 999px;
    background: linear-gradient(90deg, ${spec.accentA}, ${spec.accentB});
    color: #FFFFFF; font-size: 11px; font-weight: 800; letter-spacing: 0.1em;
  }
  .pillar {
    display: inline-block; padding: 6px 13px; border-radius: 999px;
    background: rgba(15,23,42,0.85); border: 1px solid rgba(148,163,184,0.3);
    color: #E2E8F0; font-size: 12px; font-weight: 700;
  }
  h1 {
    font-size: ${isSquare ? '52px' : '42px'};
    line-height: 1.09; font-weight: 900; letter-spacing: -0.03em;
    color: #FFFFFF; max-width: ${isSquare ? '780px' : '840px'};
  }
  .accent-line {
    width: 130px; height: 5px; border-radius: 999px;
    background: linear-gradient(90deg, ${spec.accentA}, ${spec.accentB}, ${spec.accentC});
    margin: ${isSquare ? '24px 0 26px' : '14px 0 18px'};
  }
  .cards {
    display: grid;
    grid-template-columns: ${isSquare ? '1fr' : 'repeat(3, 1fr)'};
    gap: ${isSquare ? '14px' : '14px'};
  }
  .card {
    background: linear-gradient(160deg, rgba(15,23,42,0.92), rgba(14,21,38,0.78));
    border: 1px solid rgba(148,163,184,0.22);
    border-top: 3px solid ${spec.accentB};
    border-radius: 16px;
    padding: ${isSquare ? '18px 22px' : '14px 16px'};
    display: flex; gap: 12px; align-items: flex-start;
  }
  .card:nth-child(2) { border-top-color: ${spec.accentC}; }
  .card:nth-child(3) { border-top-color: ${spec.accentA}; }
  .idx {
    font-size: 11px; font-weight: 900; min-width: 24px; height: 24px;
    border-radius: 8px; display: inline-flex; align-items: center; justify-content: center;
    background: linear-gradient(135deg, ${spec.accentA}, ${spec.accentB}); color: #FFF;
  }
  .card p { font-size: ${isSquare ? '19px' : '14px'}; line-height: 1.38; color: #E2E8F0; font-weight: 600; }
  .footer {
    display: flex; flex-direction: ${isSquare ? 'column' : 'row'};
    align-items: ${isSquare ? 'stretch' : 'center'};
    justify-content: space-between; gap: 12px;
    padding-top: ${isSquare ? '20px' : '14px'};
    border-top: 1px solid rgba(51,65,85,0.75);
  }
  .socials { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .cta {
    padding: ${isSquare ? '13px 24px' : '10px 20px'}; border-radius: 12px; text-align: center;
    background: linear-gradient(90deg, ${spec.accentA}, ${spec.accentB});
    color: #FFFFFF; font-size: ${isSquare ? '16px' : '13px'}; font-weight: 800;
    box-shadow: 0 8px 24px ${spec.glowA};
    white-space: nowrap;
  }
</style>
</head>
<body>
  <div class="glow-a"></div>
  <div class="glow-b"></div>
  <div class="grid"></div>
  ${orbHtml}
  <div class="wrap">
    <div class="header">
      <div class="brand">
        ${LOGO_SVG}
        <div>
          <div class="brand-name">Codes<span>N</span>Stack</div>
          <div class="brand-sub">SOFTWARE SERVICES</div>
        </div>
      </div>
      <div class="badge">${escapeHtml(dynamicBadge)}</div>
    </div>

    <div>
      <div class="pitch-row">
        <span class="pitch-pill">${escapeHtml(dynamicPitch)}</span>
        <span class="pillar">${escapeHtml(shortPillar)} • ${escapeHtml(date)}</span>
      </div>
      <h1>${escapeHtml(theme)}</h1>
      <div class="accent-line"></div>
      <div class="cards">
        ${points
          .map(
            (pt, i) => `<div class="card"><span class="idx">0${i + 1}</span><p>${escapeHtml(stripMarkdownBasic(pt))}</p></div>`
          )
          .join('')}
      </div>
    </div>

    <div class="footer">
      <div class="socials">${renderSocialIconRow(true)}</div>
      <div class="cta">${escapeHtml(dynamicCta)} • codesnstack.com →</div>
    </div>
  </div>
</body>
</html>`;

  const browser = await getBrowser();
  const page = await browser.newPage({
    viewport: { width: spec.width, height: spec.height },
    deviceScaleFactor: 1,
  });
  try {
    await page.setContent(html, { waitUntil: 'load' });
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    await page.screenshot({ path: outPath, type: 'png' });
    return { generated: true, file: path.basename(outPath), source: 'branded-render:png' };
  } finally {
    await page.close();
  }
}

export async function renderHtmlPdf({ title, subtitle, htmlBody, outPath }) {
  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @page { size: A4; margin: 16mm 14mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Segoe UI', Inter, Arial, sans-serif;
    color: #0F172A; background: #FFFFFF;
    font-size: 10pt; line-height: 1.5;
  }
  .header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 16px 20px; border-radius: 12px;
    background: linear-gradient(135deg, #060913 0%, #1E1B4B 55%, #0E1526 100%);
    color: #F8FAFC; margin-bottom: 14px;
  }
  .brand { display: flex; align-items: center; gap: 12px; }
  .brand-name { font-size: 17pt; font-weight: 800; letter-spacing: -0.02em; }
  .brand-name span { color: #06B6D4; }
  .brand-sub { font-size: 7pt; letter-spacing: 0.22em; color: #94A3B8; font-weight: 700; }
  .meta { text-align: right; font-size: 8pt; color: #CBD5E1; }
  .social-bar {
    display: flex; flex-wrap: wrap; gap: 8px; align-items: center;
    padding: 10px 14px; border-radius: 10px;
    background: #0F172A; margin-bottom: 14px;
  }
  .social-bar-lbl { color: #94A3B8; font-size: 8pt; font-weight: 700; margin-right: 4px; letter-spacing: 0.08em; }
  .title-block { margin-bottom: 12px; border-bottom: 2px solid #E2E8F0; padding-bottom: 8px; }
  .title-block h1 { font-size: 14.5pt; color: #0F172A; font-weight: 800; }
  .title-block p { font-size: 9pt; color: #475569; margin-top: 3px; }
  .section {
    margin-bottom: 12px; padding: 12px 14px;
    border: 1px solid #E2E8F0; border-left: 4px solid #4F46E5;
    border-radius: 10px; background: #F8FAFC; page-break-inside: avoid;
  }
  .section h2 { font-size: 11pt; color: #312E81; margin-bottom: 6px; font-weight: 800; }
  .badge {
    display: inline-block; padding: 2px 8px; border-radius: 999px;
    background: #E0E7FF; color: #3730A3; font-size: 7.5pt; font-weight: 700;
    margin-left: 6px; vertical-align: middle;
  }
  .pre { white-space: pre-wrap; font-family: 'Segoe UI', Inter, Arial, sans-serif; font-size: 9.2pt; color: #1E293B; }
  ul { padding-left: 18px; margin-top: 4px; }
  li { margin-bottom: 3px; font-size: 9pt; color: #1E293B; }
  .img-preview { width: 100%; max-height: 220px; object-fit: contain; border-radius: 8px; margin-top: 8px; border: 1px solid #CBD5E1; background: #060913; }
  .footer { margin-top: 14px; text-align: center; font-size: 8pt; color: #64748B; border-top: 1px solid #E2E8F0; padding-top: 8px; }
  .footer a { color: #4F46E5; text-decoration: none; font-weight: 700; }
</style>
</head>
<body>
  <div class="header">
    <div class="brand">
      ${LOGO_SVG}
      <div>
        <div class="brand-name">Codes<span>N</span>Stack</div>
        <div class="brand-sub">SOFTWARE SERVICES</div>
      </div>
    </div>
    <div class="meta">https://codesnstack.com<br/>USA • UK • DE • UAE • OM • PK</div>
  </div>
  <div class="social-bar">
    <span class="social-bar-lbl">CONNECT:</span>
    ${renderSocialIconRow(true)}
  </div>
  <div class="title-block">
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(subtitle)}</p>
  </div>
  ${htmlBody}
  <div class="footer">
    Generated automatically by CodesNStack AI Automation •
    <a href="https://codesnstack.com">codesnstack.com</a> •
    <a href="mailto:contact@codesnstack.com">contact@codesnstack.com</a>
  </div>
</body>
</html>`;

  const browser = await getBrowser();
  const page = await browser.newPage();
  try {
    await page.setContent(html, { waitUntil: 'load' });
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    await page.pdf({ path: outPath, format: 'A4', printBackground: true });
    return outPath;
  } finally {
    await page.close();
  }
}

export function markdownToSimpleHtml(md) {
  const lines = String(md || '').split(/\r?\n/);
  const out = [];
  let inList = false;
  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      continue;
    }
    if (line.startsWith('### ')) {
      closeList();
      out.push(`<h3 style="margin:10px 0 4px;font-size:10.5pt;color:#0F172A;">${escapeHtml(line.slice(4))}</h3>`);
    } else if (line.startsWith('## ')) {
      closeList();
      out.push(`<h2 style="margin:12px 0 5px;font-size:11.5pt;color:#312E81;">${escapeHtml(line.slice(3))}</h2>`);
    } else if (line.startsWith('# ')) {
      closeList();
      out.push(`<h1 style="margin:0 0 8px;font-size:13pt;color:#0F172A;">${escapeHtml(line.slice(2))}</h1>`);
    } else if (/^[-*•]\s+/.test(line)) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${escapeHtml(stripMarkdownBasic(line.replace(/^[-*•]\s+/, '')))}</li>`);
    } else {
      closeList();
      out.push(`<p style="margin:4px 0;font-size:9.3pt;color:#1E293B;">${escapeHtml(stripMarkdownBasic(line))}</p>`);
    }
  }
  closeList();
  return out.join('\n');
}

export { escapeHtml };

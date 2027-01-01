import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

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
const voiceoverCache = new Map();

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

function pickVisualScene(pillar, theme, accentA, accentB, accentC) {
  const text = `${pillar || ''} ${theme || ''}`.toLowerCase();
  if (/ai|llm|chatbot|rag|agent|automation|n8n/.test(text)) {
    return {
      label: 'AI & AUTOMATION',
      svg: `<svg viewBox="0 0 220 150" fill="none" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%">
        <defs>
          <linearGradient id="scG" x1="0" y1="0" x2="220" y2="150"><stop offset="0%" stop-color="${accentA}"/><stop offset="100%" stop-color="${accentB}"/></linearGradient>
        </defs>
        <path d="M40 78L110 34L180 78L110 122Z" fill="rgba(255,255,255,0.05)" stroke="${accentB}" stroke-opacity="0.45" stroke-width="1.5"/>
        <line x1="48" y1="48" x2="110" y2="75" stroke="${accentB}" stroke-width="1.8" stroke-opacity="0.7"/>
        <line x1="172" y1="44" x2="110" y2="75" stroke="${accentC}" stroke-width="1.8" stroke-opacity="0.7"/>
        <line x1="56" y1="112" x2="110" y2="75" stroke="${accentA}" stroke-width="1.8" stroke-opacity="0.7"/>
        <line x1="168" y1="110" x2="110" y2="75" stroke="${accentB}" stroke-width="1.8" stroke-opacity="0.7"/>
        <circle cx="110" cy="75" r="24" fill="url(#scG)" opacity="0.95"/>
        <circle cx="110" cy="75" r="34" stroke="${accentB}" stroke-opacity="0.4" stroke-dasharray="4 4"/>
        <path d="M101 75l6 6 12-13" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="48" cy="48" r="9" fill="#0F172A" stroke="${accentB}" stroke-width="2.2"/>
        <circle cx="172" cy="44" r="9" fill="#0F172A" stroke="${accentC}" stroke-width="2.2"/>
        <circle cx="56" cy="112" r="8" fill="#0F172A" stroke="${accentA}" stroke-width="2.2"/>
        <circle cx="168" cy="110" r="8" fill="#0F172A" stroke="${accentB}" stroke-width="2.2"/>
      </svg>`,
    };
  }
  if (/mobile|android|ios|flutter|kotlin|swift/.test(text)) {
    return {
      label: 'MOBILE APPS',
      svg: `<svg viewBox="0 0 220 150" fill="none" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%">
        <rect x="64" y="14" width="92" height="122" rx="18" fill="#0B1224" stroke="${accentB}" stroke-width="2.5"/>
        <rect x="92" y="21" width="36" height="5" rx="2.5" fill="rgba(255,255,255,0.28)"/>
        <rect x="76" y="34" width="68" height="34" rx="8" fill="${accentA}" fill-opacity="0.88"/>
        <rect x="76" y="76" width="31" height="24" rx="6" fill="rgba(255,255,255,0.12)" stroke="${accentC}" stroke-opacity="0.6"/>
        <rect x="113" y="76" width="31" height="24" rx="6" fill="rgba(255,255,255,0.08)"/>
        <rect x="76" y="108" width="68" height="14" rx="7" fill="${accentB}" fill-opacity="0.9"/>
        <circle cx="176" cy="46" r="14" fill="${accentC}" fill-opacity="0.22" stroke="${accentC}" stroke-width="2"/>
        <circle cx="44" cy="96" r="12" fill="${accentA}" fill-opacity="0.25" stroke="${accentA}" stroke-width="2"/>
      </svg>`,
    };
  }
  if (/cloud|devops|server|aws|azure|vercel|security|owasp|qa|playwright/.test(text)) {
    return {
      label: 'CLOUD & SECURITY',
      svg: `<svg viewBox="0 0 220 150" fill="none" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%">
        <path d="M68 92h84a22 22 0 0 0 4-43.6A32 32 0 0 0 94 34a26 26 0 0 0-26 26 18 18 0 0 0 0 32z" fill="rgba(255,255,255,0.08)" stroke="${accentB}" stroke-width="2.2"/>
        <path d="M110 56l24 9v18c0 16-10.5 27-24 33-13.5-6-24-17-24-33V65l24-9z" fill="${accentA}" fill-opacity="0.9" stroke="#fff" stroke-opacity="0.5" stroke-width="1.5"/>
        <path d="M100 84l7 7 14-15" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <line x1="64" y1="126" x2="156" y2="126" stroke="${accentC}" stroke-width="2" stroke-opacity="0.6" stroke-dasharray="5 5"/>
        <circle cx="64" cy="126" r="5" fill="${accentC}"/>
        <circle cx="110" cy="126" r="5" fill="${accentB}"/>
        <circle cx="156" cy="126" r="5" fill="${accentA}"/>
      </svg>`,
    };
  }
  if (/shopify|wordpress|ecommerce|e-commerce|woocommerce|ui\/ux|figma|seo/.test(text)) {
    return {
      label: 'WEB & COMMERCE',
      svg: `<svg viewBox="0 0 220 150" fill="none" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%">
        <rect x="26" y="20" width="168" height="110" rx="14" fill="#0B1224" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
        <circle cx="44" cy="36" r="4" fill="#F43F5E"/>
        <circle cx="58" cy="36" r="4" fill="#F59E0B"/>
        <circle cx="72" cy="36" r="4" fill="#10B981"/>
        <rect x="40" y="52" width="140" height="22" rx="6" fill="${accentA}" fill-opacity="0.75"/>
        <rect x="40" y="82" width="42" height="36" rx="7" fill="rgba(255,255,255,0.1)"/>
        <rect x="89" y="82" width="42" height="36" rx="7" fill="rgba(255,255,255,0.1)" stroke="${accentB}" stroke-opacity="0.7"/>
        <rect x="138" y="82" width="42" height="36" rx="7" fill="${accentC}" fill-opacity="0.28"/>
      </svg>`,
    };
  }
  return {
    label: 'ERP & ANALYTICS',
    svg: `<svg viewBox="0 0 220 150" fill="none" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%">
      <rect x="24" y="20" width="172" height="110" rx="14" fill="#0B1224" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
      <rect x="42" y="86" width="18" height="28" rx="4" fill="${accentA}"/>
      <rect x="70" y="68" width="18" height="46" rx="4" fill="${accentB}"/>
      <rect x="98" y="54" width="18" height="60" rx="4" fill="${accentC}"/>
      <rect x="126" y="62" width="18" height="52" rx="4" fill="${accentA}" fill-opacity="0.85"/>
      <rect x="154" y="40" width="18" height="74" rx="4" fill="${accentB}"/>
      <path d="M44 74L79 56L107 42L135 50L164 30" stroke="#F8FAFC" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="164" cy="30" r="5" fill="${accentC}"/>
    </svg>`,
  };
}

function pickCardIcon(text = '', index = 0) {
  const s = String(text).toLowerCase();
  if (/sec|owasp|rbac|auth|ssl|zero-trust|backup/.test(s)) {
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l8 4v6c0 5.5-3.8 10.7-8 12-4.2-1.3-8-6.5-8-12V6l8-4z"/><path d="M9 12l2 2 4-4"/></svg>`;
  }
  if (/speed|lcp|perf|fast|scale|uptime|sla|cloud/.test(s)) {
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`;
  }
  if (/api|erp|sync|data|db|sql|integrat|webhook/.test(s)) {
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/></svg>`;
  }
  const fallbacks = [
    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9 12l2 2 4-4"/></svg>`,
    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8h6.1l-4.9 3.6 1.9 5.8L12 14.6 7 18.2l1.9-5.8L4 8.8h6.1z"/></svg>`,
  ];
  return fallbacks[index % fallbacks.length];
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
  const visualScene = pickVisualScene(pillar, theme, spec.accentA, spec.accentB, spec.accentC);
  const orbHtml = dynamicMetric
    ? `<div class="orb">
    <div class="orb-num">${escapeHtml(dynamicMetric)}</div>
    <div class="orb-lbl">${escapeHtml(dynamicMetricLabel)}</div>
  </div>`
    : '';
  const stage3dHtml = `<div class="stage-3d" aria-hidden="true">
    <div class="ring-3d"></div>
    <div class="card-3d">
      <div class="card-3d-head">
        <span class="dot red"></span><span class="dot amber"></span><span class="dot green"></span>
        <span class="card-3d-tag">${escapeHtml(visualScene.label)}</span>
      </div>
      <div class="card-3d-art">${visualScene.svg}</div>
    </div>
    <div class="avatar-3d">
      <svg viewBox="0 0 120 120" width="74" height="74" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="60" cy="60" r="56" fill="#0F172A" stroke="${spec.accentB}" stroke-width="3"/>
        <circle cx="60" cy="46" r="18" fill="#FDBA74"/>
        <path d="M42 42Q60 22 78 42" fill="#1E293B"/>
        <circle cx="54" cy="46" r="2.3" fill="#0F172A"/>
        <circle cx="66" cy="46" r="2.3" fill="#0F172A"/>
        <path d="M53 54Q60 60 67 54" stroke="#7C2D12" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M32 98C34 78 45 70 60 70C75 70 86 78 88 98" fill="${spec.accentA}"/>
        <rect x="68" y="64" width="38" height="30" rx="9" fill="#1E293B" stroke="${spec.accentC}" stroke-width="2.2"/>
        <circle cx="80" cy="79" r="3.5" fill="${spec.accentB}"/>
        <circle cx="94" cy="79" r="3.5" fill="${spec.accentB}"/>
        <path d="M81 86Q87 90 93 86" stroke="${spec.accentC}" stroke-width="2" stroke-linecap="round"/>
      </svg>
    </div>
    ${orbHtml}
  </div>`;

  const BG_THEMES = [
    'radial-gradient(circle at 18% 14%, #1E296B 0%, #090F24 55%, #04070E 100%)',
    'radial-gradient(circle at 82% 18%, #3B1668 0%, #0F0A26 55%, #050510 100%)',
    'radial-gradient(circle at 16% 82%, #0C4A5E 0%, #061A28 55%, #040B12 100%)',
    'radial-gradient(circle at 84% 78%, #0F4C3E 0%, #061F1E 55%, #040C0C 100%)',
    'radial-gradient(circle at 22% 20%, #4A2511 0%, #160D1E 58%, #06060E 100%)',
  ];
  const BG_PATTERNS = [
    'background-image: linear-gradient(rgba(148,163,184,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.08) 1px, transparent 1px); background-size: 40px 40px;',
    'background-image: radial-gradient(rgba(255,255,255,0.14) 1.4px, transparent 1.4px); background-size: 28px 28px;',
    'background-image: repeating-linear-gradient(-45deg, rgba(255,255,255,0.045) 0 1px, transparent 1px 22px);',
    'background-image: radial-gradient(rgba(56,189,248,0.14) 1.8px, transparent 1.8px), linear-gradient(rgba(148,163,184,0.04) 1px, transparent 1px); background-size: 44px 44px;',
  ];
  const bgHash = Array.from(`${date}-${theme}-${platform}`).reduce((a, c) => (a * 33 + c.charCodeAt(0)) | 0, 7);
  const dynamicBg = BG_THEMES[Math.abs(bgHash) % BG_THEMES.length];
  const dynamicPattern = BG_PATTERNS[Math.abs(bgHash >> 2) % BG_PATTERNS.length];

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  @keyframes floatSoft { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-8px); } }
  @keyframes pulseGlow { 0%,100% { opacity: 0.78; } 50% { opacity: 1; } }
  body {
    width: ${spec.width}px; height: ${spec.height}px;
    background: ${dynamicBg};
    color: #F8FAFC;
    font-family: 'Segoe UI', Inter, Arial, sans-serif;
    overflow: hidden; position: relative;
  }
  .glow-a {
    position: absolute; top: -180px; right: -110px; width: 680px; height: 680px;
    background: radial-gradient(circle, ${spec.glowA} 0%, transparent 66%);
    animation: pulseGlow 5s ease-in-out infinite;
  }
  .glow-b {
    position: absolute; bottom: -210px; left: -120px; width: 690px; height: 690px;
    background: radial-gradient(circle, ${spec.glowB} 0%, transparent 66%);
  }
  .grid {
    position: absolute; inset: 0;
    ${dynamicPattern}
    mask-image: radial-gradient(ellipse at center, black 48%, transparent 94%);
  }
  .stage-3d {
    position: absolute;
    ${isSquare ? 'top: 150px; right: 44px; width: 290px; height: 240px;' : 'top: 108px; right: 48px; width: 320px; height: 252px;'}
    perspective: 1100px;
    z-index: 3;
    pointer-events: none;
  }
  .ring-3d {
    position: absolute; inset: -16px -12px auto auto; width: 250px; height: 250px;
    border-radius: 999px;
    border: 1.5px dashed rgba(148,163,184,0.28);
    box-shadow: inset 0 0 38px ${spec.glowB};
    transform: rotateX(64deg) rotateZ(-14deg);
  }
  .card-3d {
    position: relative; width: 100%; height: 100%;
    border-radius: 22px;
    background: linear-gradient(155deg, rgba(30,41,59,0.88), rgba(15,23,42,0.78));
    border: 1px solid rgba(255,255,255,0.22);
    box-shadow: 0 32px 68px rgba(0,0,0,0.62), -12px 16px 36px ${spec.glowA}, inset 0 1px 0 rgba(255,255,255,0.26);
    transform: rotateY(-12deg) rotateX(7deg);
    backdrop-filter: blur(12px);
    padding: 12px 14px;
    display: flex; flex-direction: column; gap: 8px;
    animation: floatSoft 6s ease-in-out infinite;
  }
  .card-3d-head {
    display: flex; align-items: center; gap: 6px;
    padding-bottom: 6px; border-bottom: 1px solid rgba(148,163,184,0.18);
  }
  .dot { width: 8px; height: 8px; border-radius: 999px; display: inline-block; }
  .dot.red { background: #F43F5E; } .dot.amber { background: #F59E0B; } .dot.green { background: #10B981; }
  .card-3d-tag { margin-left: auto; font-size: 9px; font-weight: 800; letter-spacing: 0.14em; color: #CBD5E1; }
  .card-3d-art { flex: 1; display: flex; align-items: center; justify-content: center; }
  .avatar-3d {
    position: absolute; top: -22px; left: -26px;
    border-radius: 999px;
    box-shadow: 0 18px 36px rgba(0,0,0,0.6), 0 0 22px ${spec.glowA};
    transform: rotate(-6deg);
  }
  .orb {
    position: absolute; bottom: -22px; left: -24px;
    min-width: 128px; padding: 11px 14px;
    border-radius: 18px;
    background: linear-gradient(145deg, rgba(15,23,42,0.96), rgba(30,41,59,0.92));
    border: 1.5px solid ${spec.accentB};
    box-shadow: 0 18px 40px rgba(0,0,0,0.58), 0 0 22px ${spec.glowB};
    transform: rotate(-4deg);
    display: flex; flex-direction: column; align-items: center; gap: 2px;
  }
  .orb-num { font-size: ${isSquare ? '20px' : '22px'}; font-weight: 900; background: linear-gradient(90deg, ${spec.accentB}, ${spec.accentC}); -webkit-background-clip: text; color: transparent; text-align: center; line-height: 1.1; white-space: nowrap; }
  .orb-lbl { font-size: 9px; font-weight: 800; letter-spacing: 0.1em; color: #E2E8F0; text-align: center; text-transform: uppercase; }
  .wrap {
    position: relative; z-index: 2; width: 100%; height: 100%;
    padding: ${isSquare ? '52px' : '38px 50px'};
    display: flex; flex-direction: column; justify-content: space-between;
  }
  .header { display: flex; align-items: center; justify-content: space-between; }
  .brand { display: flex; align-items: center; gap: 14px; }
  .brand-name { font-size: ${isSquare ? '28px' : '24px'}; font-weight: 800; letter-spacing: -0.02em; }
  .brand-name span { color: #06B6D4; }
  .brand-sub { font-size: 10px; font-weight: 700; letter-spacing: 0.24em; color: #94A3B8; margin-top: 2px; }
  .badge {
    padding: 8px 16px; border-radius: 999px;
    background: rgba(14,21,38,0.92); border: 1px solid ${spec.accentB};
    color: #F8FAFC; font-size: 11px; font-weight: 800; letter-spacing: 0.1em;
    box-shadow: 0 0 24px ${spec.glowB};
  }
  .pitch-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: ${isSquare ? '20px' : '12px'}; max-width: ${isSquare ? '630px' : '740px'}; }
  .pitch-pill {
    display: inline-block; padding: 6px 14px; border-radius: 999px;
    background: linear-gradient(90deg, ${spec.accentA}, ${spec.accentB});
    color: #FFFFFF; font-size: 11px; font-weight: 800; letter-spacing: 0.1em;
    box-shadow: 0 8px 20px ${spec.glowA};
  }
  .pillar {
    display: inline-block; padding: 6px 13px; border-radius: 999px;
    background: rgba(15,23,42,0.85); border: 1px solid rgba(148,163,184,0.3);
    color: #E2E8F0; font-size: 12px; font-weight: 700;
  }
  h1 {
    font-size: ${isSquare ? '48px' : '40px'};
    line-height: 1.09; font-weight: 900; letter-spacing: -0.03em;
    color: #FFFFFF; max-width: ${isSquare ? '640px' : '730px'};
    text-shadow: 0 6px 24px rgba(0,0,0,0.45);
  }
  .accent-line {
    width: 148px; height: 5px; border-radius: 999px;
    background: linear-gradient(90deg, ${spec.accentA}, ${spec.accentB}, ${spec.accentC});
    margin: ${isSquare ? '22px 0 24px' : '14px 0 18px'};
    box-shadow: 0 0 18px ${spec.glowB};
  }
  .cards {
    display: grid;
    grid-template-columns: ${isSquare ? '1fr' : 'repeat(3, 1fr)'};
    gap: 14px;
  }
  .card {
    background: linear-gradient(155deg, rgba(30,41,59,0.88), rgba(14,21,38,0.84));
    border: 1px solid rgba(148,163,184,0.24);
    border-top: 3px solid ${spec.accentB};
    border-radius: 16px;
    padding: ${isSquare ? '17px 20px' : '14px 16px'};
    display: flex; gap: 12px; align-items: flex-start;
    box-shadow: 0 14px 30px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.1);
  }
  .card:nth-child(2) { border-top-color: ${spec.accentC}; }
  .card:nth-child(3) { border-top-color: ${spec.accentA}; }
  .idx {
    min-width: 30px; height: 30px;
    border-radius: 9px; display: inline-flex; align-items: center; justify-content: center;
    background: linear-gradient(135deg, ${spec.accentA}, ${spec.accentB}); color: #FFF;
    box-shadow: 0 6px 14px ${spec.glowA};
  }
  .card p { font-size: ${isSquare ? '18px' : '13.5px'}; line-height: 1.38; color: #E2E8F0; font-weight: 600; }
  .footer {
    display: flex; flex-direction: ${isSquare ? 'column' : 'row'};
    align-items: ${isSquare ? 'stretch' : 'center'};
    justify-content: space-between; gap: 12px;
    padding-top: ${isSquare ? '18px' : '14px'};
    border-top: 1px solid rgba(51,65,85,0.75);
  }
  .socials { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .cta {
    padding: ${isSquare ? '13px 24px' : '10px 20px'}; border-radius: 12px; text-align: center;
    background: linear-gradient(90deg, ${spec.accentA}, ${spec.accentB});
    color: #FFFFFF; font-size: ${isSquare ? '16px' : '13px'}; font-weight: 800;
    box-shadow: 0 10px 26px ${spec.glowA};
    white-space: nowrap;
  }
</style>
</head>
<body>
  <div class="glow-a"></div>
  <div class="glow-b"></div>
  <div class="grid"></div>
  ${stage3dHtml}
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
        <span class="pillar">${escapeHtml(shortPillar)}</span>
      </div>
      <h1>${escapeHtml(theme)}</h1>
      <div class="accent-line"></div>
      <div class="cards">
        ${points
          .map(
            (pt, i) => `<div class="card"><span class="idx">${pickCardIcon(pt, i)}</span><p>${escapeHtml(stripMarkdownBasic(pt))}</p></div>`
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

async function synthesizeVoiceover(scriptText, outMp3Path) {
  const clean = String(scriptText || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const cached = voiceoverCache.get(clean);
  if (cached) {
    fs.writeFileSync(outMp3Path, cached.buffer);
    return cached.source;
  }

  // 1. OpenAI TTS (real human-sounding voice) when key is available
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
  if (openaiKey) {
    let timer;
    try {
      const controller = new AbortController();
      timer = setTimeout(() => controller.abort(), 20000);
      const res = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: 'tts-1',
          voice: process.env.OPENAI_TTS_VOICE || 'nova',
          input: clean.slice(0, 1200),
        }),
        signal: controller.signal,
      });
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        fs.writeFileSync(outMp3Path, buf);
        voiceoverCache.set(clean, { buffer: buf, source: 'openai-tts' });
        return 'openai-tts';
      }
      console.warn(`[brand-media] OpenAI voiceover failed: HTTP ${res.status}; trying the neural voice fallback.`);
    } catch {
      console.warn('[brand-media] OpenAI voiceover request failed; trying the neural voice fallback.');
    } finally {
      clearTimeout(timer);
    }
  }

  // 2. Free Microsoft Neural human voice via edge-tts CLI
  const failures = [];
  for (const bin of ['edge-tts', 'python3', 'python']) {
    try {
      if (bin === 'edge-tts') {
        execFileSync(
          'edge-tts',
          ['--voice', 'en-US-AndrewNeural', '--text', clean, '--write-media', outMp3Path],
          { stdio: 'pipe', timeout: 25000 }
        );
      } else {
        execFileSync(
          bin,
          ['-m', 'edge_tts', '--voice', 'en-US-AndrewNeural', '--text', clean, '--write-media', outMp3Path],
          { stdio: 'pipe', timeout: 25000 }
        );
      }
      if (fs.existsSync(outMp3Path) && fs.statSync(outMp3Path).size > 500) {
        const buffer = fs.readFileSync(outMp3Path);
        voiceoverCache.set(clean, { buffer, source: 'edge-tts:en-US-AndrewNeural' });
        return 'edge-tts:en-US-AndrewNeural';
      }
    } catch (error) {
      failures.push(`${bin}: ${error?.message || 'command failed'}`);
    }
  }
  console.warn(`[brand-media] Neural voiceover unavailable (${failures.join('; ') || 'no audio was generated'}).`);
  return '';
}

function probeMedia(filePath) {
  const result = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type', '-of', 'json', filePath],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 15000 }
  );
  const media = JSON.parse(result);
  return {
    durationSeconds: Number(media?.format?.duration),
    hasAudio: Array.isArray(media?.streams) && media.streams.some((stream) => stream.codec_type === 'audio'),
    hasVideo: Array.isArray(media?.streams) && media.streams.some((stream) => stream.codec_type === 'video'),
  };
}

export async function renderBrandedSocialVideo({
  theme,
  pillar,
  date,
  outPath,
  storyboard,
  episodeNumber,
  sceneImages = [],
  durationMs = 30000,
  width = 1080,
  height = 1080,
}) {
  const palette = pickPalette('instagram', `${date}-${theme}-${pillar}`);
  const storyActs = Array.isArray(storyboard?.acts) ? storyboard.acts : [];
  if (storyActs.length !== 6 || !storyboard?.voiceoverScript) {
    return { generated: false, file: null, source: 'storyboard-invalid', audio: 'none' };
  }
  const normalizedSceneImages = sceneImages.map((image) =>
    typeof image === 'string'
      ? { path: image, mimeType: path.extname(image).toLowerCase() === '.jpg' ? 'image/jpeg' : 'image/png' }
      : image
  );
  if (
    normalizedSceneImages.length !== 6 ||
    normalizedSceneImages.some((image) => !image?.path || !fs.existsSync(image.path) || !image.mimeType)
  ) {
    return { generated: false, file: null, source: 'photoreal-scenes-missing', audio: 'none' };
  }
  const scenePhotos = normalizedSceneImages.map((image) => ({
    mimeType: image.mimeType,
    base64: fs.readFileSync(image.path).toString('base64'),
  }));

  const tmpDir = path.join(path.dirname(outPath), '.tmp-video');
  fs.mkdirSync(tmpDir, { recursive: true });
  const voicePath = path.join(tmpDir, 'voiceover.mp3');
  let voiceSource = '';
  let audioDurationSeconds = 0;
  try {
    voiceSource = await synthesizeVoiceover(storyboard.voiceoverScript, voicePath);
    if (!voiceSource) throw new Error('No narration audio was generated.');
    const voiceMetadata = probeMedia(voicePath);
    if (!voiceMetadata.hasAudio || !Number.isFinite(voiceMetadata.durationSeconds)) {
      throw new Error('The generated voiceover has no readable audio track.');
    }
    audioDurationSeconds = voiceMetadata.durationSeconds;
    const maxDurationMs = Math.min(30000, Math.max(6000, Number(durationMs) || 30000));
    if (audioDurationSeconds * 1000 > maxDurationMs - 250) {
      throw new Error(`Voiceover is ${audioDurationSeconds.toFixed(1)}s; it must fit within ${maxDurationMs / 1000}s.`);
    }
  } catch (error) {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    console.warn('[brand-media] Voiceover generation failed:', error?.message || error);
    return { generated: false, file: null, source: 'voiceover-unavailable', audio: 'none' };
  }

  const renderDurationMs = Math.min(
    30000,
    Math.max(6000, Math.ceil(audioDurationSeconds * 1000 + 450))
  );

  const characterNames = {
    'stressed-owner': storyboard.protagonist?.name || 'Business owner',
    architect: storyboard.engineer?.name || 'Engineer',
    'system-workflow': `${storyboard.protagonist?.name || 'Owner'} and ${storyboard.engineer?.name || 'engineer'}`,
    'winner-team': `${storyboard.protagonist?.name || 'Owner'} and the team`,
  };
  const storySlidesMarkup = storyActs.map((act, index) => {
    const sceneImage = scenePhotos[index];
    const tone = index < 2 ? 'bad' : index > 3 ? 'good' : '';
    return `<div class="slide${index === 0 ? ' active' : ''}" id="s${index}">
      <div class="scene-photo" style="background-image:linear-gradient(90deg,rgba(3,6,14,.78),rgba(3,6,14,.22)),url('data:${sceneImage.mimeType};base64,${sceneImage.base64}')"></div>
      <div class="scene-shade"></div>
      <div class="story-copy">
        <div class="kicker ${tone}">${escapeHtml(act.kicker || act.badge || `Act ${index + 1}`)}</div>
        <h1>${escapeHtml(act.headline || '')}</h1>
        <div class="character-label">${escapeHtml(characterNames[act.cast] || `${storyboard.protagonist?.name || 'Owner'} and ${storyboard.engineer?.name || 'engineer'}`)}</div>
      </div>
    </div>`;
  }).join('');
  const sceneData = JSON.stringify(
    storyActs.map((act, index) => ({
      badge: act.badge || `ACT ${index + 1}`,
      subtitle: act.subtitle || '',
    }))
  ).replace(/</g, '\\u003c');

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: ${width}px; height: ${height}px; overflow: hidden;
    background: radial-gradient(circle at 20% 15%, #16214D 0%, #060913 62%, #03060E 100%);
    color: #F8FAFC; font-family: 'Segoe UI', Inter, Arial, sans-serif; position: relative;
  }
  .glow { position: absolute; width: 680px; height: 680px; border-radius: 999px; background: radial-gradient(circle, ${palette.glowA} 0%, transparent 65%); animation: drift 7s ease-in-out infinite alternate; }
  .glow-2 { position: absolute; right: -160px; bottom: -160px; width: 640px; height: 640px; border-radius: 999px; background: radial-gradient(circle, ${palette.glowB} 0%, transparent 66%); }
  .grid { position: absolute; inset: 0; background-image: linear-gradient(rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.06) 1px, transparent 1px); background-size: 46px 46px; }
  .stage { position: relative; z-index: 2; width: 100%; height: 100%; padding: 52px; display: flex; flex-direction: column; justify-content: space-between; }
  .top { display: flex; align-items: center; justify-content: space-between; }
  .brand { display: flex; align-items: center; gap: 14px; }
  .brand-name { font-size: 30px; font-weight: 900; } .brand-name span { color: #06B6D4; }
  .brand-sub { font-size: 11px; letter-spacing: 0.12em; color: #94A3B8; font-weight: 700; }
  .pill { padding: 9px 16px; border-radius: 999px; font-size: 13px; font-weight: 800; background: rgba(15,23,42,0.9); border: 1.5px solid ${palette.accentB}; }
  .slides { position: relative; flex: 1; display: flex; align-items: center; }
  .slide { position: absolute; inset: 0; overflow: hidden; opacity: 0; transform: translateY(28px) scale(0.98); transition: opacity 0.6s ease, transform 0.6s cubic-bezier(.2,1.2,.4,1); }
  .slide.active { opacity: 1; transform: translateY(0) scale(1); }
  .scene-photo, .scene-shade { position: absolute; inset: -2%; }
  .scene-photo { background-size: cover; background-position: center; animation: slowPan ${renderDurationMs}ms ease-in-out both; }
  .scene-shade { background: linear-gradient(180deg,rgba(3,6,14,.12),rgba(3,6,14,.2) 40%,rgba(3,6,14,.78)); }
  .story-copy { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; gap: 28px; padding: 8%; }
  .character-label { align-self: flex-start; padding: 12px 18px; border-radius: 999px; background: rgba(2,6,23,.78); border: 1px solid rgba(255,255,255,.35); font-size: 20px; font-weight: 700; }
  .kicker { font-size: 15px; font-weight: 800; letter-spacing: 0.14em; color: ${palette.accentB}; text-transform: uppercase; }
  .kicker.bad { color: #F87171; } .kicker.good { color: #34D399; }
  h1 { font-size: ${width < 1100 ? '54px' : '62px'}; line-height: 1.09; font-weight: 900; max-width: 850px; text-shadow: 0 2px 18px rgba(0,0,0,.6); }
  h1 span { background: linear-gradient(90deg, ${palette.accentB}, ${palette.accentC}); -webkit-background-clip: text; color: transparent; }
  .chips { display: flex; gap: 10px; flex-wrap: wrap; }
  .chip { padding: 8px 14px; border-radius: 999px; font-size: 15px; font-weight: 800; background: rgba(15,23,42,0.88); border: 1.5px solid ${palette.accentC}; }
  .subtitle { padding: 14px 20px; border-radius: 14px; background: rgba(2,6,23,0.88); border: 1px solid rgba(148,163,184,0.28); font-size: 20px; font-weight: 700; color: #F8FAFC; text-align: center; min-height: 60px; display: flex; align-items: center; justify-content: center; }
  .bar-wrap { height: 7px; background: rgba(51,65,85,0.7); border-radius: 999px; margin-top: 12px; overflow: hidden; }
  .bar { height: 100%; width: 0%; background: linear-gradient(90deg, ${palette.accentA}, ${palette.accentB}, #10B981); transition: width ${durationMs}ms linear; }
  @keyframes slowPan { from { transform: scale(1.02) translateY(0); } to { transform: scale(1.1) translateY(-1.5%); } }
  @keyframes drift { from { transform: translate(-100px, -100px); } to { transform: translate(110px, 70px); } }
</style>
</head>
<body>
  <div class="glow"></div><div class="glow-2"></div><div class="grid"></div>
  <div class="stage">
    <div class="top">
      <div class="brand">${LOGO_SVG}<div><div class="brand-name">Codes<span>N</span>Stack</div><div class="brand-sub">SOFTWARE • AI • AUTOMATION</div></div></div>
      <div class="pill" id="badge">${escapeHtml(storyboard.episodeTitle || 'Story episode')}</div>
    </div>
      <div class="brand-sub" style="position:absolute;top:112px;left:52px;">ILLUSTRATIVE BUSINESS STORY · ${escapeHtml(storyboard.seriesTitle || theme)} · EPISODE ${escapeHtml(episodeNumber || '')}/6</div>
    <div class="slides">${storySlidesMarkup}</div>
    <div>
      <div class="subtitle" id="sub">${escapeHtml(storyActs[0].subtitle)}</div>
      <div class="bar-wrap"><div class="bar" id="bar"></div></div>
    </div>
  </div>
  <script>
    const q = (id) => document.getElementById(id);
    const scenes = ${sceneData};
    const setScene = (idx) => {
      for (let i = 0; i < scenes.length; i++) q('s' + i).classList.toggle('active', i === idx);
      q('badge').textContent = scenes[idx].badge;
      q('sub').textContent = scenes[idx].subtitle;
    };
    setScene(0);
    setTimeout(() => { q('bar').style.width = '100%'; }, 80);
    ${storyActs.map((_, index) => index === 0 ? '' : `setTimeout(() => setScene(${index}), ${Math.round(renderDurationMs * (index / storyActs.length))});`).join('\n    ')}
  </script>
</body>
</html>`;

  let context;
  try {
    const browser = await getBrowser();
    context = await browser.newContext({
      viewport: { width, height },
      recordVideo: { dir: tmpDir, size: { width, height } },
    });
    const page = await context.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    await page.waitForTimeout(renderDurationMs);
    const vid = page.video();
    await page.close();
    await context.close();
    context = null;
    if (!vid) throw new Error('Chromium did not produce a video recording.');
    const videoPath = await vid.path();
    if (!outPath.toLowerCase().endsWith('.mp4')) {
      throw new Error('Story episodes must be exported as MP4.');
    }

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    execFileSync(
      'ffmpeg',
      [
        '-y', '-i', videoPath, '-i', voicePath,
        '-map', '0:v:0', '-map', '1:a:0',
        '-c:v', 'libx264', '-c:a', 'aac', '-b:a', '128k',
        '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
        '-preset', 'veryfast', '-crf', '23', '-t', '30', '-shortest', outPath,
      ],
      { stdio: 'pipe', timeout: 90000 }
    );

    const outputMetadata = probeMedia(outPath);
    if (!outputMetadata.hasVideo || !outputMetadata.hasAudio) {
      throw new Error('The finished MP4 is missing its video or voiceover track.');
    }
    if (!Number.isFinite(outputMetadata.durationSeconds) || outputMetadata.durationSeconds > 30) {
      throw new Error(`The finished MP4 exceeds the 30-second limit (${outputMetadata.durationSeconds}s).`);
    }

    fs.rmSync(tmpDir, { recursive: true, force: true });
    return {
      generated: true,
      file: path.basename(outPath),
      format: `${width}x${height}`,
      durationSeconds: Number(outputMetadata.durationSeconds.toFixed(2)),
      audio: voiceSource,
      voiceStyle: storyboard.voiceStyle || 'warm-conversational',
      source: 'animated-story:mp4+voice',
    };
  } catch (error) {
    if (context) {
      try { await context.close(); } catch { /* preserve the original render error */ }
    }
    if (fs.existsSync(outPath)) fs.rmSync(outPath, { force: true });
    fs.rmSync(tmpDir, { recursive: true, force: true });
    console.warn('[brand-media] Video render failed:', error?.message || error);
    return { generated: false, file: null, source: 'video-error', audio: 'none' };
  }
}

export { escapeHtml };

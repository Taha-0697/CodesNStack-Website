import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { generateDynamicStorySeries, selectEpisode, selectStorySeries } from '../lib/video-episodes.mjs';

const root = process.cwd();
const now = new Date();
const date = now.toISOString().slice(0, 10);
const timestamp = now.toISOString().slice(11, 19).replace(/:/g, '-');
const statePath = path.join(root, 'docs', 'social-story-series.json');
const archiveDocPath = path.join(root, 'docs', 'social-story-archive.md');
const VIDEO_WIDTH = 1080;
const VIDEO_HEIGHT = 1080;
let activeOutputDirectory = path.join(root, 'social-media', 'videos', date, timestamp, 'CodesNStack-Story');

function writeStoryAndCaptionsDocs(series, rendered, fullVideo) {
  const defaultTags = [
    '#CodesNStack', '#SoftwareHouse', '#CustomERP', '#OdooEnterprise', '#WebDevelopment',
    '#MobileAppDevelopment', '#AIAutomation', '#AIChatbots', '#BusinessGrowth', '#DigitalTransformation',
    '#MuscatTech', '#OmanBusiness', '#UAETech', '#DubaiBusiness', '#PakistanTech', '#USABusiness',
    '#CloudDevOps', '#SaaSDevelopment', '#ShopifyExperts', '#WordPressAgency', '#LeadGeneration',
    '#WorkflowAutomation', '#ZeroToHero', '#TechSolutions', '#StartupGrowth', '#EcommerceSolutions',
  ];
  const tags = Array.from(new Set([...(series.hashtags || []), ...defaultTags])).slice(0, 30).join(' ');
  const lines = [
    `# ${series.storyTitle} (${series.market})`,
    `- **Generated:** ${new Date().toISOString()}`,
    `- **Mode:** ${series.generatedBy || 'dynamic'} (${series.aiProvider || 'pool'})`,
    `- **Website:** https://codesnstack.com | **WhatsApp:** +968-7419-8879 | **Email:** contact@codesnstack.com`,
    `- **Socials:** IG @codesnstack.ai | FB /CodesNStack | LinkedIn /company/codesnstack`,
    '',
    '## Master Social Caption',
    series.socialCaption || `From manual spreadsheet chaos to a live 24/7 automated ${series.market} brand with CodesNStack! Visit https://codesnstack.com or WhatsApp +968-7419-8879.`,
    '',
    '## Hashtags',
    tags,
    '',
    '## Episodes & Scripts',
    ...rendered.map((r) => [
      `### Episode ${r.episode}: ${r.title} (${r.durationSeconds}s)`,
      `- **Video:** \`${r.file}\``,
      `- **Captions:** \`${r.captions}\``,
      `- **Voices:** ${r.voicesUsed.join(', ')}`,
      '',
    ].join('\n')),
    fullVideo ? `### Full Story Video (${fullVideo.durationSeconds}s)\n- **Video:** \`${fullVideo.file}\`\n` : '',
  ].join('\n');

  fs.writeFileSync(path.join(activeOutputDirectory, 'story-and-captions.md'), lines, 'utf8');

  const archiveHeader = fs.existsSync(archiveDocPath)
    ? ''
    : '# CodesNStack Dynamic Video Stories & Captions Archive\n\nAutomatically updated on every workflow run so no story is ever repeated.\n\n';
  fs.appendFileSync(archiveDocPath, `${archiveHeader}---\n${lines}\n`, 'utf8');
}

function loadSeriesState() {
  try {
    if (fs.existsSync(statePath)) return JSON.parse(fs.readFileSync(statePath, 'utf8'));
  } catch {
    // ignore corrupt state
  }
  return { totalRuns: 0, lastEpisode: 0 };
}

function saveSeriesState(next) {
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, JSON.stringify(next, null, 2), 'utf8');
}

function escapeHtml(raw) {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatSrtTime(seconds) {
  const ms = Math.max(0, Math.round(seconds * 1000));
  const h = String(Math.floor(ms / 3600000)).padStart(2, '0');
  const m = String(Math.floor((ms % 3600000) / 60000)).padStart(2, '0');
  const s = String(Math.floor((ms % 60000) / 1000)).padStart(2, '0');
  return `${h}:${m}:${s},${String(ms % 1000).padStart(3, '0')}`;
}

function probeDuration(filePath) {
  try {
    const out = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
    ).trim();
    const sec = Number(out);
    return Number.isFinite(sec) && sec > 0 ? sec : 0;
  } catch {
    return 0;
  }
}

function synthesizeSceneAudio(text, voiceName, outMp3, outWav) {
  for (const bin of ['edge-tts', 'python3', 'python']) {
    try {
      const args =
        bin === 'edge-tts'
          ? ['--voice', voiceName, '--rate=+3%', '--text', text, '--write-media', outMp3]
          : ['-m', 'edge_tts', '--voice', voiceName, '--rate=+3%', '--text', text, '--write-media', outMp3];
      execFileSync(bin, args, { stdio: 'pipe', timeout: 30000 });
      if (fs.existsSync(outMp3) && fs.statSync(outMp3).size > 1000) {
        return { path: outMp3, engine: `edge-tts:${voiceName}`, duration: probeDuration(outMp3) || 7.5 };
      }
    } catch {
      // try next
    }
  }
  try {
    execFileSync('espeak-ng', ['-v', 'en-us+m3', '-s', '145', '-w', outWav, text], { stdio: 'pipe' });
    return { path: outWav, engine: 'espeak-ng', duration: probeDuration(outWav) || 7.5 };
  } catch {
    return { path: '', engine: 'silent-preview', duration: 7.5 };
  }
}

function buildUiSketchSvg(uiCard, accent) {
  if (uiCard === 'chaos' || uiCard === 'alert') {
    return `<svg viewBox="0 0 340 160" width="340" height="160" fill="none" xmlns="http://www.w3.org/2000/svg" class="ui-pop">
      <rect x="10" y="12" width="320" height="136" rx="18" fill="#1E1020" stroke="#F43F5E" stroke-width="2.5"/>
      <rect x="26" y="30" width="120" height="16" rx="5" fill="#FB7185" fill-opacity="0.35"/>
      <rect x="26" y="58" width="288" height="22" rx="6" fill="#0F172A" stroke="#FB7185" stroke-opacity="0.45"/>
      <text x="38" y="73" fill="#FDA4AF" font-size="11" font-weight="700">FINAL_ORDERS_v9_OLD.xlsx  ⚠️ CONFLICT</text>
      <rect x="26" y="90" width="288" height="22" rx="6" fill="#0F172A" stroke="#F59E0B" stroke-opacity="0.45"/>
      <text x="38" y="105" fill="#FDE68A" font-size="11" font-weight="700">WhatsApp: 19 Unread Leads Waiting (6h ago)</text>
      <circle cx="304" cy="36" r="14" fill="#E11D48" class="pulse"/><text x="304" y="41" text-anchor="middle" fill="#FFF" font-size="14" font-weight="900">!</text>
    </svg>`;
  }
  if (uiCard === 'referral' || uiCard === 'blueprint') {
    return `<svg viewBox="0 0 340 160" width="340" height="160" fill="none" xmlns="http://www.w3.org/2000/svg" class="ui-pop">
      <rect x="10" y="12" width="320" height="136" rx="18" fill="#0B142B" stroke="${accent}" stroke-width="2.5"/>
      <circle cx="52" cy="54" r="20" fill="#4F46E5"/><text x="52" y="59" text-anchor="middle" fill="#FFF" font-size="14" font-weight="900">C</text>
      <text x="86" y="48" fill="#F8FAFC" font-size="14" font-weight="800">CodesNStack Architecture Plan</text>
      <text x="86" y="67" fill="#38BDF8" font-size="11" font-weight="700">Web ERP + Mobile + AI Chatbot + n8n</text>
      <rect x="26" y="92" width="88" height="36" rx="10" fill="#1E293B" stroke="#38BDF8" stroke-opacity="0.6"/><text x="70" y="114" text-anchor="middle" fill="#E2E8F0" font-size="11" font-weight="800">1. Audit</text>
      <rect x="126" y="92" width="88" height="36" rx="10" fill="#1E293B" stroke="#22D3EE" stroke-opacity="0.6"/><text x="170" y="114" text-anchor="middle" fill="#E2E8F0" font-size="11" font-weight="800">2. Build</text>
      <rect x="226" y="92" width="88" height="36" rx="10" fill="#065F46" stroke="#34D399"/><text x="270" y="114" text-anchor="middle" fill="#FFF" font-size="11" font-weight="800">3. Support</text>
    </svg>`;
  }
  if (uiCard === 'search-contact') {
    return `<svg viewBox="0 0 340 160" width="340" height="160" fill="none" xmlns="http://www.w3.org/2000/svg" class="ui-pop">
      <rect x="10" y="10" width="320" height="140" rx="16" fill="#091224" stroke="${accent}" stroke-width="2.5"/>
      <!-- Browser Top Bar -->
      <rect x="10" y="10" width="320" height="24" rx="10" fill="#1E293B"/>
      <circle cx="26" cy="22" r="4" fill="#FB7185"/><circle cx="38" cy="22" r="4" fill="#FBBF24"/><circle cx="50" cy="22" r="4" fill="#34D399"/>
      <rect x="64" y="14" width="248" height="16" rx="8" fill="#0F172A"/>
      <text x="74" y="25" fill="#7DD3FC" font-size="9" font-weight="700">🔒 https://codesnstack.com • Muscat HQ</text>
      <!-- Website Hero Preview -->
      <text x="24" y="54" fill="#F8FAFC" font-size="13" font-weight="900">CodesNStack Software House</text>
      <text x="24" y="70" fill="#38BDF8" font-size="9.5" font-weight="700">Custom ERPs • Odoo • Web &amp; Mobile • AI Agents</text>
      <rect x="24" y="80" width="140" height="26" rx="7" fill="#0F172A" stroke="#34D399" stroke-opacity="0.5"/>
      <text x="32" y="96" fill="#34D399" font-size="9" font-weight="800">★ 4.9 Google • Case Studies</text>
      <rect x="174" y="80" width="140" height="26" rx="7" fill="#0284C7"/>
      <text x="244" y="96" text-anchor="middle" fill="#FFF" font-size="9.5" font-weight="800">Book Free Audit →</text>
      <rect x="24" y="114" width="290" height="24" rx="7" fill="#064E3B" stroke="#34D399" stroke-opacity="0.6"/>
      <text x="36" y="130" fill="#ECFDF5" font-size="10" font-weight="800">💬 WhatsApp &amp; Website Inquiry Sent ✓</text>
    </svg>`;
  }
  if (uiCard === 'dashboard-status') {
    return `<svg viewBox="0 0 340 160" width="340" height="160" fill="none" xmlns="http://www.w3.org/2000/svg" class="ui-pop">
      <rect x="10" y="10" width="320" height="140" rx="16" fill="#081826" stroke="#22D3EE" stroke-width="2.5"/>
      <text x="24" y="30" fill="#38BDF8" font-size="10" font-weight="900">LIVE ERP &amp; USER ANALYTICS DASHBOARD</text>
      <rect x="24" y="38" width="92" height="44" rx="9" fill="#0F172A" stroke="#34D399" stroke-opacity="0.55"/>
      <text x="32" y="57" fill="#34D399" font-size="13" font-weight="900">+185%</text>
      <text x="32" y="72" fill="#94A3B8" font-size="8.5" font-weight="700">Active Users</text>
      <rect x="124" y="38" width="92" height="44" rx="9" fill="#0F172A" stroke="#38BDF8" stroke-opacity="0.55"/>
      <text x="132" y="57" fill="#38BDF8" font-size="13" font-weight="900">38.4%</text>
      <text x="132" y="72" fill="#94A3B8" font-size="8.5" font-weight="700">Lead Conv.</text>
      <rect x="224" y="38" width="92" height="44" rx="9" fill="#0F172A" stroke="#A78BFA" stroke-opacity="0.55"/>
      <text x="232" y="57" fill="#A78BFA" font-size="13" font-weight="900">99.98%</text>
      <text x="232" y="72" fill="#94A3B8" font-size="8.5" font-weight="700">ERP Uptime</text>
      <!-- Animated User Analytics Sparkline -->
      <rect x="24" y="90" width="292" height="50" rx="10" fill="#0F172A" stroke="#1E293B"/>
      <path d="M36 128 L78 120 L120 122 L168 108 L216 112 L262 98 L302 94" stroke="#34D399" stroke-width="3" stroke-linecap="round"/>
      <circle cx="302" cy="94" r="4" fill="#34D399" class="pulse"/>
      <text x="36" y="106" fill="#CBD5E1" font-size="9" font-weight="800">● 24/7 AI Chatboxes: 94% Auto-Resolved (1.2s)</text>
    </svg>`;
  }
  if (uiCard === 'aibot' || uiCard === 'mobile') {
    return `<svg viewBox="0 0 340 160" width="340" height="160" fill="none" xmlns="http://www.w3.org/2000/svg" class="ui-pop">
      <rect x="10" y="12" width="320" height="136" rx="18" fill="#091B26" stroke="${accent}" stroke-width="2.5"/>
      <rect x="26" y="28" width="210" height="32" rx="12" fill="#1E293B"/>
      <text x="38" y="48" fill="#E2E8F0" font-size="11" font-weight="700">Customer: "Need ERP pricing ASAP"</text>
      <rect x="86" y="70" width="228" height="36" rx="12" fill="#0E7490"/>
      <text x="98" y="92" fill="#FFF" font-size="11" font-weight="800">AI Bot: Replied in 1.2s &amp; synced CRM ✓</text>
      <text x="26" y="130" fill="#34D399" font-size="11" font-weight="800">● 24/7 WhatsApp + Web + Mobile Synced</text>
    </svg>`;
  }
  return `<svg viewBox="0 0 340 160" width="340" height="160" fill="none" xmlns="http://www.w3.org/2000/svg" class="ui-pop">
    <rect x="10" y="12" width="320" height="136" rx="18" fill="#081C18" stroke="#34D399" stroke-width="2.5"/>
    <rect x="30" y="92" width="24" height="38" rx="5" fill="#4F46E5"/>
    <rect x="64" y="74" width="24" height="56" rx="5" fill="#0EA5E9"/>
    <rect x="98" y="54" width="24" height="76" rx="5" fill="#22D3EE"/>
    <rect x="132" y="34" width="24" height="96" rx="5" fill="#10B981"/>
    <path d="M36 80L76 62L110 44L144 26" stroke="#34D399" stroke-width="4" stroke-linecap="round"/>
    <text x="176" y="56" fill="#34D399" font-size="16" font-weight="900">0 → HERO GROWTH</text>
    <text x="176" y="78" fill="#E2E8F0" font-size="11" font-weight="700">✓ Web ERP Live</text>
    <text x="176" y="96" fill="#E2E8F0" font-size="11" font-weight="700">✓ 24/7 AI Leads</text>
    <text x="176" y="114" fill="#E2E8F0" font-size="11" font-weight="700">✓ Dedicated Support</text>
  </svg>`;
}

function buildCharacterSvg(cast, accent) {
  if (cast === 'us-client') {
    return `<svg viewBox="0 0 340 280" width="320" height="265" fill="none" xmlns="http://www.w3.org/2000/svg" class="float-3d">
      <defs>
        <linearGradient id="suitUS" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#0F172A"/></linearGradient>
        <radialGradient id="skinUS" cx="45%" cy="38%" r="60%"><stop offset="0%" stop-color="#FDE2C8"/><stop offset="100%" stop-color="#E8B490"/></radialGradient>
      </defs>
      <ellipse cx="170" cy="262" rx="125" ry="13" fill="rgba(0,0,0,0.55)"/>
      <rect x="155" y="122" width="30" height="26" rx="10" fill="#E8B490"/>
      <path d="M100 210C104 156 132 140 170 140C208 140 236 156 240 210H100Z" fill="url(#suitUS)"/>
      <path d="M150 140L170 176L190 140" fill="#F8FAFC"/>
      <path d="M166 152L170 198L174 152Z" fill="#0284C7"/>
      <!-- Realistic Ears, Jawline & Hair -->
      <circle cx="131" cy="92" r="7" fill="#E8B490"/><circle cx="209" cy="92" r="7" fill="#E8B490"/>
      <rect x="134" y="48" width="72" height="80" rx="34" fill="url(#skinUS)"/>
      <path d="M132 76C134 42 158 34 182 38C202 42 210 56 208 76C190 58 152 60 132 76Z" fill="#451A03"/>
      <!-- Expressive Eyebrows, Nose Bridge & Catchlight Eyes -->
      <path d="M148 77Q156 72 164 76" stroke="#451A03" stroke-width="3" stroke-linecap="round"/>
      <path d="M176 76Q184 72 192 77" stroke="#451A03" stroke-width="3" stroke-linecap="round"/>
      <path d="M170 86V99Q173 102 168 103" stroke="#C98A63" stroke-width="2.2" stroke-linecap="round"/>
      <g class="blink" style="transform-origin:170px 88px"><ellipse cx="156" cy="88" rx="5.5" ry="4.5" fill="#FFF"/><ellipse cx="184" cy="88" rx="5.5" ry="4.5" fill="#FFF"/><circle cx="156" cy="88" r="3.2" fill="#1E3A8A"/><circle cx="184" cy="88" r="3.2" fill="#1E3A8A"/><circle cx="157.2" cy="86.8" r="1.2" fill="#FFF"/><circle cx="185.2" cy="86.8" r="1.2" fill="#FFF"/></g>
      <ellipse cx="170" cy="112" rx="8.5" ry="4.5" fill="#9F1239" class="lip-mouth" style="transform-origin:170px 112px"/>
    </svg>`;
  }
  if (cast === 'pakistani-female-lead') {
    return `<svg viewBox="0 0 340 280" width="320" height="265" fill="none" xmlns="http://www.w3.org/2000/svg" class="float-3d">
      <defs>
        <linearGradient id="blazerPF" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0EA5E9"/><stop offset="100%" stop-color="#0369A1"/></linearGradient>
        <linearGradient id="dupattaPF" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#6366F1"/><stop offset="100%" stop-color="#312E81"/></linearGradient>
        <radialGradient id="skinPF" cx="45%" cy="38%" r="60%"><stop offset="0%" stop-color="#F1C29B"/><stop offset="100%" stop-color="#C98D63"/></radialGradient>
      </defs>
      <ellipse cx="170" cy="262" rx="125" ry="13" fill="rgba(0,0,0,0.55)"/>
      <circle cx="170" cy="112" r="106" stroke="${accent}" stroke-opacity="0.28" stroke-width="2" stroke-dasharray="8 8"/>
      <path d="M98 210C104 156 132 140 170 140C208 140 236 156 242 210H98Z" fill="url(#blazerPF)"/>
      <path d="M122 146C146 164 194 164 218 146L228 210H198L170 176L142 210H112L122 146Z" fill="url(#dupattaPF)"/>
      <path d="M124 88C124 48 146 36 170 36C194 36 216 48 216 88L222 144C206 136 192 132 170 132C148 132 134 136 118 144L124 88Z" fill="#1E1B4B"/>
      <rect x="155" y="122" width="30" height="24" rx="10" fill="#C98D63"/>
      <rect x="136" y="50" width="68" height="76" rx="33" fill="url(#skinPF)"/>
      <path d="M134 78C142 50 166 44 202 58C208 66 208 74 206 80C188 68 156 68 134 78Z" fill="#1E1B4B"/>
      <!-- Sleek Tech Glasses -->
      <rect x="142" y="79" width="24" height="16" rx="5" stroke="#0F172A" stroke-width="2.6" fill="rgba(56,189,248,0.12)"/>
      <rect x="174" y="79" width="24" height="16" rx="5" stroke="#0F172A" stroke-width="2.6" fill="rgba(56,189,248,0.12)"/>
      <line x1="166" y1="87" x2="174" y2="87" stroke="#0F172A" stroke-width="2.4"/>
      <g class="blink" style="transform-origin:170px 87px"><circle cx="154" cy="87" r="3.6" fill="#0F172A"/><circle cx="186" cy="87" r="3.6" fill="#0F172A"/><circle cx="155.2" cy="85.8" r="1.2" fill="#FFF"/><circle cx="187.2" cy="85.8" r="1.2" fill="#FFF"/></g>
      <ellipse cx="170" cy="110" rx="8" ry="4.3" fill="#9F1239" class="lip-mouth" style="transform-origin:170px 110px"/>
    </svg>`;
  }
  if (cast === 'gcc-manager') {
    return `<svg viewBox="0 0 340 280" width="320" height="265" fill="none" xmlns="http://www.w3.org/2000/svg" class="float-3d">
      <defs>
        <linearGradient id="jacketGM" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0F766E"/><stop offset="100%" stop-color="#134E4A"/></linearGradient>
        <radialGradient id="skinGM" cx="45%" cy="38%" r="60%"><stop offset="0%" stop-color="#ECC19C"/><stop offset="100%" stop-color="#C88D63"/></radialGradient>
      </defs>
      <ellipse cx="170" cy="262" rx="125" ry="13" fill="rgba(0,0,0,0.55)"/>
      <circle cx="170" cy="112" r="106" stroke="${accent}" stroke-opacity="0.28" stroke-width="2" stroke-dasharray="8 8"/>
      <rect x="155" y="122" width="30" height="24" rx="10" fill="#C88D63"/>
      <path d="M98 210C104 156 132 140 170 140C208 140 236 156 242 210H98Z" fill="url(#jacketGM)"/>
      <path d="M150 140L170 174L190 140" fill="#F8FAFC"/>
      <rect x="196" y="166" width="24" height="30" rx="4" fill="#F8FAFC" stroke="#38BDF8" stroke-width="2"/>
      <circle cx="208" cy="176" r="5" fill="#0284C7"/>
      <rect x="134" y="48" width="72" height="78" rx="34" fill="url(#skinGM)"/>
      <path d="M132 76C136 42 158 34 182 38C202 42 208 56 208 76C190 58 152 60 132 76Z" fill="#1E293B"/>
      <path d="M138 96C142 120 156 128 170 128C184 128 198 120 202 96C192 108 182 114 170 114C158 114 148 108 138 96Z" fill="#1E293B"/>
      <g class="blink" style="transform-origin:170px 88px"><circle cx="155" cy="88" r="4" fill="#0F172A"/><circle cx="185" cy="88" r="4" fill="#0F172A"/><circle cx="156.2" cy="86.8" r="1.3" fill="#FFF"/><circle cx="186.2" cy="86.8" r="1.3" fill="#FFF"/></g>
      <ellipse cx="170" cy="109" rx="8" ry="4.5" fill="#7C2D12" class="lip-mouth" style="transform-origin:170px 109px"/>
    </svg>`;
  }
  if (cast === 'omani-boss') {
    return `<svg viewBox="0 0 340 280" width="320" height="265" fill="none" xmlns="http://www.w3.org/2000/svg" class="float-3d">
      <defs>
        <linearGradient id="dishdasha" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F8FAFC"/><stop offset="100%" stop-color="#CBD5E1"/></linearGradient>
        <linearGradient id="vestO" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1E293B"/><stop offset="100%" stop-color="#0F172A"/></linearGradient>
      </defs>
      <ellipse cx="170" cy="262" rx="125" ry="13" fill="rgba(0,0,0,0.55)"/>
      <rect x="155" y="122" width="30" height="24" rx="10" fill="#D99B72"/>
      <!-- Omani Dishdasha & Tailored Vest -->
      <path d="M98 208C104 154 132 138 170 138C208 138 236 154 242 208H98Z" fill="url(#dishdasha)"/>
      <path d="M114 208C118 164 134 144 152 140L156 208H114Z" fill="url(#vestO)"/>
      <path d="M226 208C222 164 206 144 188 140L184 208H226Z" fill="url(#vestO)"/>
      <line x1="170" y1="146" x2="170" y2="188" stroke="#94A3B8" stroke-width="3"/>
      <circle cx="170" cy="192" r="4" fill="#64748B"/>
      <!-- Head & Traditional Omani Kuma Cap -->
      <circle cx="170" cy="90" r="37" fill="#D99B72"/>
      <path d="M133 78C136 46 154 38 170 38C186 38 204 46 207 78Z" fill="#F8FAFC" stroke="#0284C7" stroke-width="3"/>
      <path d="M136 68H204" stroke="#F59E0B" stroke-width="3" stroke-dasharray="6 5"/>
      <!-- Neat Beard & Mustache -->
      <path d="M138 96C140 120 154 128 170 128C186 128 200 120 202 96C194 108 182 114 170 114C158 114 146 108 138 96Z" fill="#1E293B"/>
      <g class="blink" style="transform-origin:170px 88px"><circle cx="155" cy="88" r="4.3" fill="#0F172A"/><circle cx="185" cy="88" r="4.3" fill="#0F172A"/><circle cx="156.5" cy="86.5" r="1.4" fill="#FFF"/><circle cx="186.5" cy="86.5" r="1.4" fill="#FFF"/></g>
      <ellipse cx="170" cy="108" rx="8" ry="4.5" fill="#7C2D12" class="lip-mouth" style="transform-origin:170px 108px"/>
    </svg>`;
  }
  if (cast === 'arabic-client') {
    return `<svg viewBox="0 0 340 280" width="320" height="265" fill="none" xmlns="http://www.w3.org/2000/svg" class="float-3d">
      <defs>
        <linearGradient id="hijabA" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0D9488"/><stop offset="100%" stop-color="#115E59"/></linearGradient>
        <linearGradient id="blazerA" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#0F172A"/></linearGradient>
      </defs>
      <ellipse cx="170" cy="262" rx="125" ry="13" fill="rgba(0,0,0,0.55)"/>
      <path d="M100 208C104 156 132 140 170 140C208 140 236 156 240 208H100Z" fill="url(#blazerA)"/>
      <path d="M122 86C122 46 144 34 170 34C196 34 218 46 218 86L228 158C208 148 190 142 170 142C150 142 132 148 112 158L122 86Z" fill="url(#hijabA)"/>
      <circle cx="170" cy="88" r="33" fill="#E6B89C"/>
      <g class="blink" style="transform-origin:170px 88px"><circle cx="157" cy="88" r="4.2" fill="#0F172A"/><circle cx="183" cy="88" r="4.2" fill="#0F172A"/><circle cx="158.3" cy="86.5" r="1.4" fill="#FFF"/><circle cx="184.3" cy="86.5" r="1.4" fill="#FFF"/></g>
      <ellipse cx="170" cy="106" rx="8" ry="4.5" fill="#9F1239" class="lip-mouth" style="transform-origin:170px 106px"/>
    </svg>`;
  }
  if (cast === 'pakistani-client') {
    return `<svg viewBox="0 0 340 280" width="320" height="265" fill="none" xmlns="http://www.w3.org/2000/svg" class="float-3d">
      <defs>
        <linearGradient id="suitP" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1E3A8A"/><stop offset="100%" stop-color="#172554"/></linearGradient>
      </defs>
      <ellipse cx="170" cy="262" rx="125" ry="13" fill="rgba(0,0,0,0.55)"/>
      <rect x="155" y="122" width="30" height="24" rx="10" fill="#D4956A"/>
      <path d="M102 208C106 156 132 140 170 140C208 140 234 156 238 208H102Z" fill="url(#suitP)"/>
      <path d="M152 140L170 174L188 140" fill="#F8FAFC"/>
      <circle cx="170" cy="88" r="36" fill="#D4956A"/>
      <path d="M134 80C136 48 156 38 176 40C196 42 206 58 206 80C188 64 152 64 134 80Z" fill="#0F172A"/>
      <path d="M140 98C144 120 156 126 170 126C184 126 196 120 200 98C190 108 180 112 170 112C160 112 150 108 140 98Z" fill="#0F172A"/>
      <g class="blink" style="transform-origin:170px 88px"><circle cx="156" cy="88" r="4.2" fill="#0F172A"/><circle cx="184" cy="88" r="4.2" fill="#0F172A"/><circle cx="157.5" cy="86.5" r="1.4" fill="#FFF"/><circle cx="185.5" cy="86.5" r="1.4" fill="#FFF"/></g>
      <ellipse cx="170" cy="107" rx="8" ry="4.5" fill="#7C2D12" class="lip-mouth" style="transform-origin:170px 107px"/>
    </svg>`;
  }
  if (cast === 'stressed') {
    return `<svg viewBox="0 0 340 280" width="320" height="265" fill="none" xmlns="http://www.w3.org/2000/svg" class="char-shake">
      <defs>
        <linearGradient id="deskG" x1="0" y1="0" x2="340" y2="280"><stop offset="0%" stop-color="#334155"/><stop offset="100%" stop-color="#0F172A"/></linearGradient>
        <linearGradient id="blazerR" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FB7185"/><stop offset="100%" stop-color="#BE123C"/></linearGradient>
      </defs>
      <ellipse cx="170" cy="262" rx="125" ry="13" fill="rgba(0,0,0,0.55)"/>
      <rect x="40" y="196" width="260" height="22" rx="9" fill="url(#deskG)" stroke="#64748B" stroke-width="2"/>
      <rect x="54" y="144" width="52" height="52" rx="6" fill="#F8FAFC" transform="rotate(-7 80 170)"/>
      <rect x="60" y="154" width="38" height="5" rx="2" fill="#94A3B8"/>
      <rect x="60" y="165" width="30" height="5" rx="2" fill="#CBD5E1"/>
      <rect x="236" y="138" width="52" height="58" rx="6" fill="#FECDD3" transform="rotate(8 262 167)"/>
      <!-- Neck & Illustrated Jacket -->
      <rect x="156" y="122" width="28" height="24" rx="10" fill="#FDBA74"/>
      <path d="M108 196C112 152 135 138 170 138C205 138 228 152 232 196H108Z" fill="url(#blazerR)"/>
      <path d="M152 138L170 168L188 138" fill="#FFF1F2"/>
      <!-- Hand on head gesture -->
      <path d="M118 172C102 154 102 114 128 96" stroke="#FDBA74" stroke-width="14" stroke-linecap="round"/>
      <!-- Human Head & Hair -->
      <path d="M126 84C126 52 146 38 170 38C194 38 214 54 214 86L218 122C206 116 196 110 190 100L150 100C144 110 134 116 122 122L126 84Z" fill="#1E1B4B"/>
      <circle cx="170" cy="88" r="37" fill="#FDBA74"/>
      <path d="M133 78C140 50 166 42 198 56C205 64 208 72 207 80C190 70 158 68 133 78Z" fill="#1E1B4B"/>
      <path d="M148 76L161 80" stroke="#1E1B4B" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M192 76L179 80" stroke="#1E1B4B" stroke-width="3.5" stroke-linecap="round"/>
      <g class="blink" style="transform-origin:170px 88px"><circle cx="156" cy="88" r="4.5" fill="#0F172A"/><circle cx="184" cy="88" r="4.5" fill="#0F172A"/><circle cx="157.5" cy="86.5" r="1.5" fill="#FFF"/><circle cx="185.5" cy="86.5" r="1.5" fill="#FFF"/></g>
      <ellipse cx="170" cy="108" rx="9" ry="5" fill="#881337" class="lip-mouth" style="transform-origin:170px 108px"/>
    </svg>`;
  }
  if (cast === 'architect') {
    return `<svg viewBox="0 0 340 280" width="320" height="265" fill="none" xmlns="http://www.w3.org/2000/svg" class="float-3d">
      <defs>
        <linearGradient id="suitB" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#6366F1"/><stop offset="100%" stop-color="#312E81"/></linearGradient>
        <linearGradient id="screenB" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0EA5E9"/><stop offset="100%" stop-color="#10B981"/></linearGradient>
      </defs>
      <ellipse cx="170" cy="262" rx="125" ry="13" fill="rgba(0,0,0,0.55)"/>
      <!-- Architect Character -->
      <rect x="104" y="122" width="26" height="22" rx="9" fill="#FDBA74"/>
      <path d="M58 202C62 156 84 140 117 140C150 140 172 156 176 202H58Z" fill="url(#suitB)"/>
      <path d="M102 140L117 174L132 140" fill="#E0E7FF"/>
      <path d="M164 166L208 144" stroke="#FDBA74" stroke-width="13" stroke-linecap="round"/>
      <circle cx="117" cy="88" r="35" fill="#FDBA74"/>
      <path d="M82 82C84 52 104 42 124 44C144 46 154 62 152 82C136 68 98 68 82 82Z" fill="#0F172A"/>
      <g class="blink" style="transform-origin:117px 88px"><circle cx="105" cy="88" r="4" fill="#0F172A"/><circle cx="129" cy="88" r="4" fill="#0F172A"/><circle cx="106.5" cy="86.5" r="1.4" fill="#FFF"/><circle cx="130.5" cy="86.5" r="1.4" fill="#FFF"/></g>
      <ellipse cx="117" cy="107" rx="8" ry="4.5" fill="#7C2D12" class="lip-mouth" style="transform-origin:117px 107px"/>
      <!-- Glowing 3D Workstation Monitor -->
      <rect x="188" y="96" width="124" height="92" rx="14" fill="#0F172A" stroke="url(#screenB)" stroke-width="3.5"/>
      <rect x="202" y="112" width="96" height="14" rx="5" fill="${accent}" fill-opacity="0.35"/>
      <rect x="202" y="134" width="64" height="12" rx="5" fill="#38BDF8" fill-opacity="0.55"/>
      <rect x="202" y="154" width="84" height="12" rx="5" fill="#10B981" fill-opacity="0.6"/>
      <rect x="234" y="188" width="32" height="14" rx="4" fill="#334155"/>
    </svg>`;
  }
  if (cast === 'robot') {
    return `<svg viewBox="0 0 340 280" width="320" height="265" fill="none" xmlns="http://www.w3.org/2000/svg" class="float-3d">
      <defs>
        <linearGradient id="suitC" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#06B6D4"/><stop offset="100%" stop-color="#0F766E"/></linearGradient>
      </defs>
      <ellipse cx="170" cy="262" rx="125" ry="13" fill="rgba(0,0,0,0.55)"/>
      <!-- Human Engineer + Floating Holo AI Assistant -->
      <rect x="102" y="122" width="26" height="22" rx="9" fill="#FDE68A"/>
      <path d="M56 206C60 158 84 142 115 142C146 142 170 158 174 206H56Z" fill="url(#suitC)"/>
      <circle cx="115" cy="88" r="35" fill="#FDE68A"/>
      <path d="M80 82C80 50 100 38 118 40C138 42 152 58 150 84C134 68 96 68 80 82Z" fill="#1E293B"/>
      <g class="blink" style="transform-origin:115px 88px"><circle cx="103" cy="88" r="4" fill="#0F172A"/><circle cx="127" cy="88" r="4" fill="#0F172A"/></g>
      <ellipse cx="115" cy="107" rx="8" ry="4.5" fill="#7C2D12" class="lip-mouth" style="transform-origin:115px 107px"/>
      <!-- 3D Holo Assistant Orb -->
      <g class="arm-wave" style="transform-origin:246px 128px">
        <circle cx="246" cy="128" r="56" fill="#0F172A" stroke="${accent}" stroke-width="4"/>
        <circle cx="246" cy="128" r="42" fill="#1E293B"/>
        <circle cx="231" cy="120" r="7" fill="#38BDF8"/><circle cx="261" cy="120" r="7" fill="#38BDF8"/>
        <ellipse cx="246" cy="142" rx="11" ry="5" fill="#10B981" class="lip-mouth" style="transform-origin:246px 142px"/>
      </g>
    </svg>`;
  }
  return `<svg viewBox="0 0 340 280" width="320" height="265" fill="none" xmlns="http://www.w3.org/2000/svg" class="float-3d">
    <defs>
      <linearGradient id="winA" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#10B981"/><stop offset="100%" stop-color="#047857"/></linearGradient>
      <linearGradient id="winB" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#6366F1"/><stop offset="100%" stop-color="#3730A3"/></linearGradient>
    </defs>
    <ellipse cx="170" cy="262" rx="125" ry="13" fill="rgba(0,0,0,0.55)"/>
    <!-- Celebrating Founder + Architect -->
    <path d="M58 214C62 164 84 146 114 146C144 146 166 164 170 214H58Z" fill="url(#winA)"/>
    <circle cx="114" cy="96" r="35" fill="#FDBA74"/>
    <path d="M79 88C82 54 102 44 122 46C142 48 150 64 149 88C132 72 96 72 79 88Z" fill="#1E1B4B"/>
    <g class="blink" style="transform-origin:114px 96px"><circle cx="102" cy="96" r="4" fill="#0F172A"/><circle cx="126" cy="96" r="4" fill="#0F172A"/></g>
    <ellipse cx="114" cy="114" rx="9" ry="5" fill="#065F46" class="lip-mouth" style="transform-origin:114px 114px"/>
    <path d="M174 214C178 168 198 150 226 150C254 150 274 168 278 214H174Z" fill="url(#winB)"/>
    <circle cx="226" cy="102" r="33" fill="#FDE68A"/>
    <path d="M193 96C195 66 212 56 232 58C250 60 260 74 259 96C242 82 210 82 193 96Z" fill="#0F172A"/>
    <circle cx="215" cy="102" r="3.8" fill="#0F172A"/><circle cx="237" cy="102" r="3.8" fill="#0F172A"/>
    <path d="M216 116Q226 125 236 116" stroke="#065F46" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`;
}

async function renderEpisode(episode) {
  const epDir = path.join(activeOutputDirectory, `ep${episode.episode}`);
  fs.mkdirSync(epDir, { recursive: true });
  const finalPath = path.join(epDir, `ep${episode.episode}.mp4`);
  const captionsPath = path.join(epDir, `ep${episode.episode}.srt`);
  const tmpDir = fs.mkdtempSync(path.join(epDir, `tmp-`));
  const sceneAudioFiles = [];
  const timedScenes = [];
  let cursorSec = 0;

  for (let i = 0; i < episode.scenes.length; i++) {
    const sc = episode.scenes[i];
    const mp3 = path.join(tmpDir, `scene-${i}.mp3`);
    const wav = path.join(tmpDir, `scene-${i}.wav`);
    const audio = synthesizeSceneAudio(sc.speech, sc.voice, mp3, wav);
    const startSec = cursorSec;
    const durSec = Math.max(4.5, audio.duration + 0.35);
    cursorSec += durSec;
    if (audio.path && fs.existsSync(audio.path)) sceneAudioFiles.push(audio.path);
    timedScenes.push({ ...sc, startSec, endSec: cursorSec, durationMs: Math.round(durSec * 1000), engine: audio.engine });
  }

  const totalSeconds = cursorSec;
  const totalMs = Math.ceil(totalSeconds * 1000) + 300;

  // Build exact SRT subtitles aligned to each voiceover clip
  const srt = timedScenes
    .map((s, idx) => `${idx + 1}\n${formatSrtTime(s.startSec)} --> ${formatSrtTime(s.endSec)}\n${s.speech}\n`)
    .join('\n');
  fs.writeFileSync(captionsPath, srt, 'utf8');

  // Concatenate per-scene audio files into one voiceover track
  let voiceTrackPath = '';
  if (sceneAudioFiles.length > 0) {
    const listFile = path.join(tmpDir, 'concat.txt');
    const wavParts = [];
    for (let i = 0; i < sceneAudioFiles.length; i++) {
      const partWav = path.join(tmpDir, `part-${i}.wav`);
      execFileSync('ffmpeg', ['-y', '-i', sceneAudioFiles[i], '-ar', '44100', '-ac', '2', partWav], { stdio: 'pipe' });
      wavParts.push(`file '${partWav.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`);
    }
    fs.writeFileSync(listFile, wavParts.join('\n'), 'utf8');
    voiceTrackPath = path.join(tmpDir, 'full-voice.wav');
    execFileSync('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', voiceTrackPath], { stdio: 'pipe' });
  }

function buildOfficeBackdropSvg(layout = 'muscat-glass-hq', accent = '#38BDF8') {
  const layouts = {
    'dubai-skyline-suite': `<rect x="40" y="30" width="180" height="320" rx="10" fill="rgba(56,189,248,0.06)" stroke="${accent}" stroke-opacity="0.22"/><rect x="240" y="60" width="120" height="290" rx="6" fill="rgba(167,139,250,0.07)"/><rect x="760" y="40" width="260" height="310" rx="12" fill="rgba(56,189,248,0.06)" stroke="${accent}" stroke-opacity="0.2"/><rect x="810" y="100" width="70" height="250" fill="rgba(15,23,42,0.55)"/><rect x="900" y="75" width="90" height="275" fill="rgba(15,23,42,0.45)"/>`,
    'lahore-factory-office': `<rect x="20" y="210" width="1040" height="8" fill="${accent}" fill-opacity="0.22"/><rect x="60" y="80" width="260" height="120" rx="10" fill="rgba(15,23,42,0.5)" stroke="${accent}" stroke-opacity="0.25"/><rect x="760" y="80" width="260" height="120" rx="10" fill="rgba(15,23,42,0.5)" stroke="${accent}" stroke-opacity="0.25"/><line x1="80" y1="120" x2="290" y2="120" stroke="#34D399" stroke-opacity="0.4" stroke-width="3"/><line x1="780" y1="145" x2="990" y2="145" stroke="#38BDF8" stroke-opacity="0.4" stroke-width="3"/>`,
    'austin-startup-studio': `<rect x="30" y="50" width="300" height="180" rx="18" fill="rgba(79,70,229,0.08)" stroke="${accent}" stroke-opacity="0.2"/><rect x="750" y="50" width="300" height="180" rx="18" fill="rgba(16,185,129,0.08)" stroke="${accent}" stroke-opacity="0.2"/><circle cx="180" cy="140" r="56" fill="${accent}" fill-opacity="0.08"/><circle cx="900" cy="140" r="56" fill="#34D399" fill-opacity="0.08"/>`,
    'warehouse-ops-floor': `<path d="M0 320 L1080 320 M0 400 L1080 400" stroke="${accent}" stroke-opacity="0.16" stroke-width="2"/><rect x="50" y="130" width="150" height="180" rx="8" fill="rgba(15,23,42,0.48)" stroke="${accent}" stroke-opacity="0.2"/><rect x="880" y="130" width="150" height="180" rx="8" fill="rgba(15,23,42,0.48)" stroke="${accent}" stroke-opacity="0.2"/>`,
    'muscat-glass-hq': `<path d="M40 310 L40 120 Q130 40 220 120 L220 310 Z" fill="rgba(56,189,248,0.06)" stroke="${accent}" stroke-opacity="0.2"/><path d="M860 310 L860 120 Q950 40 1040 120 L1040 310 Z" fill="rgba(16,185,129,0.06)" stroke="${accent}" stroke-opacity="0.2"/>`,
  };
  return `<svg class="office-bg" viewBox="0 0 1080 1080" fill="none" xmlns="http://www.w3.org/2000/svg">${layouts[layout] || layouts['muscat-glass-hq']}</svg>`;
}

function buildUserEffectsSvg(accent = '#38BDF8') {
  return `<svg class="user-fx" viewBox="0 0 1080 1080" fill="none" xmlns="http://www.w3.org/2000/svg">
    <!-- Hand-drawn sketch connector & corner crosshairs -->
    <path class="fx-dash" d="M390 520 C470 465, 520 565, 610 510" stroke="${accent}" stroke-width="3" stroke-dasharray="10 8" stroke-linecap="round" opacity="0.65"/>
    <path d="M38 112 H70 M54 96 V128" stroke="${accent}" stroke-width="2" stroke-opacity="0.35"/>
    <path d="M1010 936 H1042 M1026 920 V952" stroke="#34D399" stroke-width="2" stroke-opacity="0.35"/>
    <!-- Floating User Reaction Badges -->
    <g class="fx-float" style="animation-delay:0s">
      <rect x="64" y="290" width="136" height="40" rx="20" fill="rgba(15,23,42,0.86)" stroke="#34D399" stroke-width="2"/>
      <text x="132" y="316" text-anchor="middle" fill="#ECFDF5" font-size="15" font-weight="800">⚡ +1 New Lead</text>
    </g>
    <g class="fx-float" style="animation-delay:1.1s">
      <rect x="880" y="275" width="132" height="40" rx="20" fill="rgba(15,23,42,0.86)" stroke="#FBBF24" stroke-width="2"/>
      <text x="946" y="301" text-anchor="middle" fill="#FEF3C7" font-size="15" font-weight="800">★ 4.9 Rated</text>
    </g>
    <g class="fx-float" style="animation-delay:0.6s">
      <rect x="448" y="346" width="184" height="38" rx="19" fill="rgba(15,23,42,0.88)" stroke="${accent}" stroke-width="2"/>
      <text x="540" y="370" text-anchor="middle" fill="#E0F2FE" font-size="14" font-weight="800">● Live AI Sync ✓</text>
    </g>
    <!-- Rising Sparkle Particles -->
    <circle class="fx-rise" cx="145" cy="760" r="5" fill="${accent}" opacity="0.55"/>
    <circle class="fx-rise" cx="320" cy="820" r="4" fill="#34D399" opacity="0.5" style="animation-delay:0.8s"/>
    <circle class="fx-rise" cx="765" cy="790" r="5" fill="#A78BFA" opacity="0.55" style="animation-delay:1.4s"/>
    <circle class="fx-rise" cx="935" cy="740" r="4" fill="#FBBF24" opacity="0.5" style="animation-delay:0.4s"/>
  </svg>`;
}

  const slidesHtml = timedScenes
    .map(
      (s, i) => `<div class="slide${i === 0 ? ' active' : ''}" id="s${i}" style="background:${s.bg}">
        <div class="grid"></div>
        ${buildOfficeBackdropSvg(s.officeLayout, s.accent)}
        ${buildUserEffectsSvg(s.accent)}
        <div class="orb orb1" style="background:${s.accent}"></div>
        <div class="orb orb2"></div>
        <div class="stage">
          <div class="top">
            <div class="brand-row">
              <svg viewBox="0 0 180 180" width="46" height="46" xmlns="http://www.w3.org/2000/svg">
                <defs><linearGradient id="cnsLogoG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4F46E5"/><stop offset="100%" stop-color="#06B6D4"/></linearGradient></defs>
                <rect x="10" y="10" width="160" height="160" rx="36" fill="url(#cnsLogoG)"/>
                <path d="M90 40 L138 65 L90 90 L42 65 Z" fill="#fff"/>
                <path d="M42 84 L90 109 L138 84" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>
                <path d="M42 103 L90 128 L138 103" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/>
              </svg>
              <div class="brand"><strong>Codes<span>N</span>Stack</strong><small>${escapeHtml(episode.arc)}</small></div>
            </div>
            <div class="pill" style="border-color:${s.accent}">${escapeHtml(s.badge)}</div>
          </div>
          <div class="center">
            <div class="kicker" style="color:${s.accent}">${escapeHtml(s.kicker)}</div>
            <h1>${escapeHtml(s.headline)}</h1>
            <div class="speaker-tag">🎙️ ${escapeHtml(s.speaker)}</div>
            <div class="visual-row">
              <div class="art">${buildCharacterSvg(s.cast, s.accent)}</div>
              <div class="ui-wrap">${buildUiSketchSvg(s.uiCard, s.accent)}</div>
            </div>
            <div class="card" style="border-left-color:${s.accent}">${escapeHtml(s.detail)}</div>
          </div>
          <div class="bottom">
            <div class="sub">${escapeHtml(s.speech)}</div>
            <div class="bar-wrap"><div class="bar" style="width:${Math.round(((i + 1) / timedScenes.length) * 100)}%"></div></div>
            <div class="cta">🌐 codesnstack.com • 📱 +968-7419-8879 • IG @codesnstack.ai • FB /CodesNStack • in /company/codesnstack</div>
          </div>
        </div>
      </div>`
    )
    .join('');

  const switchTimers = timedScenes
    .slice(1)
    .map(
      (s, idx) =>
        `setTimeout(() => { for (let j = 0; j < ${timedScenes.length}; j++) document.getElementById('s' + j).classList.toggle('active', j === ${idx + 1}); }, ${Math.round(s.startSec * 1000)});`
    )
    .join('\n');

  const html = `<!doctype html><html><head><meta charset="utf-8" /><style>
    * { box-sizing:border-box; margin:0; padding:0; }
    body { width:${VIDEO_WIDTH}px; height:${VIDEO_HEIGHT}px; overflow:hidden; background:#050814; color:#F8FAFC; font-family:'Segoe UI',Inter,Arial,sans-serif; position:relative; }
    .slide { position:absolute; inset:0; opacity:0; transform:scale(0.97); transition:opacity 0.45s ease, transform 0.45s ease; }
    .slide.active { opacity:1; transform:scale(1); }
    .grid { position:absolute; inset:0; background-image:linear-gradient(rgba(148,163,184,0.07) 1px,transparent 1px),linear-gradient(90deg,rgba(148,163,184,0.07) 1px,transparent 1px); background-size:48px 48px; }
    .office-bg { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; opacity:0.85; z-index:1; }
    .user-fx { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:3; }
    .fx-float { animation:fxFloat 3.2s ease-in-out infinite alternate; }
    .fx-rise { animation:fxRise 4.2s ease-in-out infinite; }
    .fx-dash { animation:fxDash 1.8s linear infinite; }
    @keyframes fxFloat { from { transform:translateY(0); } to { transform:translateY(-12px); } }
    @keyframes fxRise { 0% { transform:translateY(0) scale(0.85); opacity:0; } 35% { opacity:0.75; } 100% { transform:translateY(-110px) scale(1.15); opacity:0; } }
    @keyframes fxDash { from { stroke-dashoffset:36; } to { stroke-dashoffset:0; } }
    .stage { position:relative; z-index:2; height:100%; padding:40px 48px; display:flex; flex-direction:column; justify-content:space-between; }
    .top { display:flex; align-items:center; justify-content:space-between; gap:14px; }
    .brand-row { display:flex; align-items:center; gap:12px; }
    .brand { display:flex; flex-direction:column; font-size:32px; line-height:1; } .brand span { color:#06B6D4; } .brand small { font-size:11px; letter-spacing:0.16em; color:#CBD5E1; margin-top:4px; text-transform:uppercase; }
    .pill { padding:8px 16px; border-radius:999px; background:rgba(15,23,42,0.9); border:2px solid #38BDF8; font-size:13px; font-weight:900; white-space:nowrap; }
    .center { display:flex; flex-direction:column; align-items:center; text-align:center; gap:14px; }
    .kicker { font-size:16px; font-weight:900; letter-spacing:0.14em; text-transform:uppercase; }
    h1 { font-size:44px; line-height:1.08; font-weight:900; max-width:940px; text-shadow:0 10px 26px rgba(0,0,0,0.65); }
    .speaker-tag { padding:6px 14px; border-radius:999px; background:rgba(15,23,42,0.85); border:1px solid rgba(148,163,184,0.35); font-size:14px; font-weight:800; color:#E2E8F0; }
    .visual-row { display:flex; align-items:center; justify-content:center; gap:24px; width:100%; perspective:1100px; }
    .art { position:relative; padding:12px 18px; border-radius:26px; background:linear-gradient(145deg,rgba(30,41,59,0.78),rgba(15,23,42,0.88)); border:1.5px solid rgba(56,189,248,0.35); box-shadow:0 28px 64px rgba(0,0,0,0.7), 0 0 38px rgba(56,189,248,0.22); transform:rotateY(4deg); }
    .art::before { content:''; position:absolute; inset:8px; border-radius:18px; background:radial-gradient(circle at 50% 25%, rgba(56,189,248,0.18), transparent 70%); pointer-events:none; }
    .ui-wrap { filter:drop-shadow(0 24px 44px rgba(0,0,0,0.65)) drop-shadow(0 0 22px rgba(34,211,238,0.25)); transform:rotateY(-4deg); }
    .card { padding:14px 20px; border-radius:16px; background:rgba(15,23,42,0.9); border:1px solid rgba(148,163,184,0.28); border-left:7px solid #38BDF8; font-size:19px; line-height:1.32; font-weight:700; max-width:920px; }
    .bottom { display:flex; flex-direction:column; gap:10px; }
    .sub { padding:13px 18px; border-radius:14px; background:rgba(2,6,23,0.92); border:1px solid rgba(148,163,184,0.3); font-size:18px; font-weight:700; text-align:center; }
    .bar-wrap { height:7px; background:rgba(51,65,85,0.7); border-radius:999px; overflow:hidden; }
    .bar { height:100%; background:linear-gradient(90deg,#4F46E5,#06B6D4,#10B981); }
    .cta { align-self:center; padding:10px 20px; border-radius:12px; background:linear-gradient(90deg,#4F46E5,#06B6D4,#10B981); font-size:13.5px; font-weight:900; box-shadow:0 12px 30px rgba(79,70,229,0.55); letter-spacing:0.01em; }
    .orb { position:absolute; border-radius:999px; filter:blur(90px); opacity:0.32; pointer-events:none; animation:orbFloat 6s ease-in-out infinite alternate; }
    .orb1 { width:420px; height:420px; top:-80px; left:-80px; }
    .orb2 { width:380px; height:380px; bottom:-90px; right:-70px; background:#06B6D4; animation-delay:1.5s; }
    @keyframes orbFloat { from { transform:translate(0,0) scale(1); } to { transform:translate(35px,25px) scale(1.12); } }
    .float-3d { animation:float3d 2.4s ease-in-out infinite; }
    .char-shake { animation:shake 0.45s ease-in-out infinite alternate; }
    .lip-mouth { animation:lip 0.19s ease-in-out infinite alternate; }
    .blink { animation:blink 3.1s infinite; }
    .arm-wave { animation:wave 0.9s ease-in-out infinite alternate; }
    .pulse { animation:pulse 0.9s ease-in-out infinite alternate; }
    .ui-pop { animation:uipop 2.6s ease-in-out infinite; }
    @keyframes float3d { 0%,100% { transform:translateY(0) perspective(1000px) rotateY(-5deg) rotateX(1deg); } 50% { transform:translateY(-10px) perspective(1000px) rotateY(5deg) rotateX(-1deg); } }
    @keyframes shake { from { transform:translateX(-4px) rotate(-1deg); } to { transform:translateX(4px) rotate(1deg); } }
    @keyframes lip { 0% { transform:scaleY(0.35); } 50% { transform:scaleY(1.45); } 100% { transform:scaleY(0.7); } }
    @keyframes blink { 0%,92%,100% { transform:scaleY(1); } 96% { transform:scaleY(0.12); } }
    @keyframes wave { from { transform:rotate(-12deg); } to { transform:rotate(24deg); } }
    @keyframes pulse { from { opacity:0.65; } to { opacity:1; } }
    @keyframes uipop { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-5px); } }
  </style></head><body>${slidesHtml}<script>${switchTimers}</script></body></html>`;

  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  let renderedFilePath = finalPath;
  try {
    const context = await browser.newContext({
      viewport: { width: VIDEO_WIDTH, height: VIDEO_HEIGHT },
      recordVideo: { dir: tmpDir, size: { width: VIDEO_WIDTH, height: VIDEO_HEIGHT } },
    });
    const page = await context.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    await page.waitForTimeout(totalMs);
    const vid = page.video();
    await page.close();
    const rawVideoPath = path.join(tmpDir, 'raw-recording.webm');
    await vid.saveAs(rawVideoPath);
    await context.close();
    try {
      const ffArgs = ['-y', '-i', rawVideoPath];
      if (voiceTrackPath && fs.existsSync(voiceTrackPath)) {
        ffArgs.push('-i', voiceTrackPath, '-c:a', 'aac', '-b:a', '128k', '-shortest');
      } else {
        ffArgs.push('-an');
      }
      ffArgs.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', finalPath);
      execFileSync('ffmpeg', ffArgs, { stdio: 'inherit' });
    } catch {
      renderedFilePath = finalPath.replace(/\.mp4$/i, '.webm');
      fs.copyFileSync(rawVideoPath, renderedFilePath);
    }
  } finally {
    await browser.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const result = {
    generatedAt: new Date().toISOString(),
    episode: episode.episode,
    arc: episode.arc,
    title: episode.title,
    file: path.relative(root, renderedFilePath).split(path.sep).join('/'),
    format: '1:1 (1080x1080 — Instagram, Facebook, LinkedIn & Shorts compatible)',
    durationSeconds: Number(totalSeconds.toFixed(2)),
    voicesUsed: Array.from(new Set(timedScenes.map((s) => s.engine))),
    captions: path.relative(root, captionsPath).split(path.sep).join('/'),
  };
  console.log(`[story-video] Rendered Ep ${episode.episode}: ${result.file} (${result.durationSeconds}s, voices=${result.voicesUsed.join(', ')})`);
  return result;
}

async function main() {
  const renderAll = process.argv.includes('--all-episodes') || String(process.env.ALL_EPISODES || '').toLowerCase() === 'true';
  const epArgMatch = process.argv.find((a) => a.startsWith('--episode='));
  const seriesArgMatch = process.argv.find((a) => a.startsWith('--series='));
  const explicitEpisode = epArgMatch ? Number(epArgMatch.split('=')[1]) : null;
  const explicitSeriesId = seriesArgMatch ? seriesArgMatch.split('=')[1] : '';
  const state = loadSeriesState();
  const recentStories = Array.isArray(state.history) ? state.history : [];

  const selectedSeries = explicitSeriesId
    ? selectStorySeries(state.seriesRuns || state.totalRuns || 0, explicitSeriesId)
    : await generateDynamicStorySeries({
        recentStories,
        seriesRuns: state.seriesRuns || state.totalRuns || 0,
      });
  const storySlug = (selectedSeries.storyTitle || 'CodesNStack-Story').replace(/[<>:"/\\|?*]+/g, '').trim();
  activeOutputDirectory = path.join(root, 'social-media', 'videos', date, timestamp, storySlug);
  fs.mkdirSync(activeOutputDirectory, { recursive: true });

  const episodesToRender = renderAll
    ? selectedSeries.episodes
    : [selectEpisode(explicitEpisode, state.totalRuns, selectedSeries.id)];

  const rendered = [];
  for (const ep of episodesToRender) {
    rendered.push(await renderEpisode(ep));
  }

  let fullVideo = null;
  if (rendered.length > 1 && rendered.every((r) => r.file.endsWith('.mp4'))) {
    const fullDir = path.join(activeOutputDirectory, 'full-video');
    fs.mkdirSync(fullDir, { recursive: true });
    const fullMp4 = path.join(fullDir, 'full-video.mp4');
    const concatList = path.join(fullDir, 'concat.txt');
    fs.writeFileSync(
      concatList,
      rendered.map((r) => `file '${path.join(root, r.file).replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'),
      'utf8'
    );
    execFileSync('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', concatList, '-c', 'copy', fullMp4], { stdio: 'pipe' });
    fs.rmSync(concatList, { force: true });
    fullVideo = {
      file: path.relative(root, fullMp4).split(path.sep).join('/'),
      durationSeconds: Number(rendered.reduce((acc, r) => acc + r.durationSeconds, 0).toFixed(2)),
      episodesIncluded: rendered.map((r) => r.episode),
    };
    console.log(`[story-video] Rendered Full Story (${selectedSeries.market}): ${fullVideo.file} (${fullVideo.durationSeconds}s)`);
  }

  const last = rendered[rendered.length - 1];
  const nextHistory = [...recentStories, `${selectedSeries.storyTitle} (${selectedSeries.market})`].slice(-30);
  saveSeriesState({
    totalRuns: (Number(state.totalRuns) || 0) + rendered.length,
    seriesRuns: (Number(state.seriesRuns) || 0) + 1,
    lastSeriesId: selectedSeries.id,
    lastMarket: selectedSeries.market,
    lastEpisode: last.episode,
    lastTitle: last.title,
    history: nextHistory,
    updatedAt: new Date().toISOString(),
  });

  writeStoryAndCaptionsDocs(selectedSeries, rendered, fullVideo);

  const reportPayload = rendered.length === 1
    ? rendered[0]
    : {
        generatedAt: new Date().toISOString(),
        seriesId: selectedSeries.id,
        market: selectedSeries.market,
        storyTitle: selectedSeries.storyTitle,
        totalEpisodes: rendered.length,
        episodes: rendered,
        fullVideo,
      };
  fs.writeFileSync(path.join(activeOutputDirectory, 'story-video-report.json'), JSON.stringify(reportPayload, null, 2), 'utf8');
}

main().catch((err) => {
  console.error('[story-video] Failed:', err?.message || err);
  process.exit(1);
});

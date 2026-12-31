import { withCodesNStackAiPersona } from './ai-marketing-persona.mjs';
import { callExpertAi } from './ai-router.mjs';

/**
 * CodesNStack AI Video Director Agent
 * Plans unique 30-second (6-act) business marketing storyboards,
 * character animations, synced subtitles, and human voiceover scripts
 * using the multi-LLM auto-failover router (OpenCode AI + free pool).
 */

const VALID_CAST = ['stressed-owner', 'architect', 'ai-robot', 'winner-team'];

function buildFallbackStoryboard(theme, pillar) {
  const shortTopic = String(theme || pillar || 'AI & Software Modernization').slice(0, 72);
  return {
    provider: 'director-fallback',
    title: shortTopic,
    voiceStyle: 'confident-executive',
    voiceoverScript: [
      'Running a growing business with outdated spreadsheets, messy files, and slow replies costs you real customers every single day.',
      'Your office team wastes hours on copy-paste work while ready-to-buy leads wait on WhatsApp and email with no answer.',
      'Then you make one smart call to CodesNStack. Our senior architects and intelligent AI agents map a clear upgrade plan.',
      `We build custom ERPs, Odoo, SaaS dashboards, web and mobile apps, Shopify, WordPress, AI chatbots, and automation around ${shortTopic}.`,
      'Now AI agents respond to every customer 24/7, qualify leads automatically, and hand hot prospects straight to your team.',
      'From slow manual operations to a fast, automated, top-selling business. Book your free consultation at codesnstack.com today.',
    ].join(' '),
    acts: [
      { badge: 'ACT 1 • OLD BUSINESS', kicker: 'Before CodesNStack', headline: 'Outdated Tools & Missed Leads?', subtitle: 'Running on spreadsheets, messy files, and slow replies costs real customers every day.', cast: 'stressed-owner' },
      { badge: 'ACT 2 • BOTTLENECKS', kicker: 'Hidden Office Cost', headline: 'Hours Lost to Copy-Paste Work', subtitle: 'Your team chases manual tasks while warm leads wait on WhatsApp and email.', cast: 'stressed-owner' },
      { badge: 'ACT 3 • THE CALL', kicker: 'Who Did You Call?', headline: 'CodesNStack Architects + AI Agents', subtitle: 'One smart call puts senior architects and AI agents on your upgrade roadmap.', cast: 'architect' },
      { badge: 'ACT 4 • WHAT WE BUILD', kicker: 'Complete Upgrade', headline: 'ERP, Odoo, Apps, AI & Automation', subtitle: `Tailored engineering around ${shortTopic} without vendor lock-in.`, cast: 'ai-robot' },
      { badge: 'ACT 5 • 24/7 AI AGENTS', kicker: 'Always-On Growth', headline: 'Instant Replies & Auto-Synced CRM', subtitle: 'AI agents reply 24/7, qualify leads, and alert your team instantly.', cast: 'ai-robot' },
      { badge: 'ACT 6 • TOP SELLER', kicker: 'Scaled & Automated', headline: 'Modern Business. Real Growth.', subtitle: 'Visit codesnstack.com or message us on WhatsApp to start today.', cast: 'winner-team' },
    ],
  };
}

function parseStoryboard(raw) {
  try {
    const cleaned = String(raw || '').replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : cleaned);
    if (!Array.isArray(parsed?.acts) || parsed.acts.length < 4) return null;
    const acts = parsed.acts.slice(0, 6).map((a, idx) => ({
      badge: String(a?.badge || `ACT ${idx + 1}`).slice(0, 28),
      kicker: String(a?.kicker || 'CodesNStack').slice(0, 36),
      headline: String(a?.headline || 'Upgrade Your Business').slice(0, 56),
      subtitle: String(a?.subtitle || '').slice(0, 140),
      cast: VALID_CAST.includes(a?.cast) ? a.cast : VALID_CAST[idx % VALID_CAST.length],
    }));
    const script = String(parsed?.voiceoverScript || acts.map((a) => a.subtitle).join(' ')).trim();
    return {
      title: String(parsed?.title || 'CodesNStack Commercial').slice(0, 72),
      voiceStyle: String(parsed?.voiceStyle || 'confident-executive'),
      voiceoverScript: script,
      acts,
    };
  } catch {
    return null;
  }
}

export async function directVideoStoryboard({ theme, pillar, keyDataPoints = [], recentThemes = [] }) {
  const avoid = recentThemes.length ? `\nAvoid repeating recent topics: ${recentThemes.slice(0, 8).join('; ')}` : '';
  const prompt = withCodesNStackAiPersona(
    `You are the AI Video Director, Storyboarder & Voiceover Writer for CodesNStack's 30-second animated business marketing commercial.
Topic: ${theme}
Service Pillar: ${pillar}
Key Points: ${(keyDataPoints || []).join(' | ')}${avoid}

Create a compelling 6-act story (5 seconds per act = 30 seconds total):
- Act 1: Old outdated business pain (stressed office owner, manual chaos)
- Act 2: Costly daily bottleneck (lost leads, slow replies)
- Act 3: Calling CodesNStack (architect + AI agent step in with the idea)
- Act 4: What CodesNStack builds & upgrades (ERPs, Odoo, web/mobile apps, Shopify/WordPress, AI chatbots, n8n)
- Act 5: 24/7 AI agents & human team collaborating smoothly
- Act 6: Top-selling modern business outcome + clear CTA to codesnstack.com

Return STRICT JSON (no markdown fences):
{
  "title": "Short video title",
  "voiceStyle": "confident-executive",
  "voiceoverScript": "Full natural 65-80 word voiceover script for a real human-sounding 30s read (NO emojis, NO raw URLs except codesnstack.com)",
  "acts": [
    {
      "badge": "ACT 1 • SHORT LABEL",
      "kicker": "Short 2-4 word kicker",
      "headline": "Punchy headline (max 7 words)",
      "subtitle": "One crisp spoken subtitle line for this 5s act",
      "cast": "stressed-owner | architect | ai-robot | winner-team"
    }
  ]
}`,
    'social-posts'
  );

  const routed = await callExpertAi({
    prompt,
    temperature: 0.82,
    maxTokens: 1100,
    parseJson: parseStoryboard,
  });

  if (routed.ok && routed.parsed) {
    return { provider: routed.provider, ...routed.parsed };
  }
  return buildFallbackStoryboard(theme, pillar);
}

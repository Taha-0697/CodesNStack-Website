import { callExpertAi } from './ai-router.mjs';

const MARKETS = [
  { name: 'Oman (Muscat HQ)', cast: 'omani-boss', voice: 'en-GB-RyanNeural' },
  { name: 'UAE (Dubai & Abu Dhabi)', cast: 'arabic-client', voice: 'en-GB-SoniaNeural' },
  { name: 'Pakistan (Lahore & Karachi)', cast: 'pakistani-client', voice: 'en-AU-WilliamMultilingualNeural' },
  { name: 'USA (B2B & SaaS)', cast: 'us-client', voice: 'en-US-AndrewNeural' },
];

const OFFICE_LAYOUTS = [
  'muscat-glass-hq',
  'dubai-skyline-suite',
  'lahore-factory-office',
  'austin-startup-studio',
  'warehouse-ops-floor',
];

const TRENDING_ISSUES = [
  '47 conflicting spreadsheets & double-booked inventory',
  'unanswered after-hours Instagram & WhatsApp DMs wasting ad spend',
  'manual GCC VAT invoicing & multi-branch reconciliation errors',
  'factory-to-port export delays & missed US/EU buyer RFQs overnight',
  'bloated per-seat SaaS tools with 14-hour B2B lead response lag',
  'disconnected POS, warehouse & courier dispatch losing repeat buyers',
];

function parseDynamicSeriesJson(raw, marketObj, runSeed = 0) {
  try {
    const cleaned = String(raw || '').replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : cleaned);
    if (!parsed?.storyTitle || !Array.isArray(parsed?.episodes) || parsed.episodes.length !== 3) return null;
    const bgs = [
      'radial-gradient(circle at 20% 20%, #7F1D1D 0%, #3B0764 45%, #090D16 100%)',
      'radial-gradient(circle at 22% 20%, #1E3A8A 0%, #0F172A 55%, #05050B 100%)',
      'radial-gradient(circle at 20% 20%, #0E7490 0%, #1E1B4B 52%, #05050B 100%)',
      'radial-gradient(circle at 78% 72%, #065F46 0%, #1E1B4B 52%, #040B09 100%)',
    ];
    const accents = ['#FB7185', '#38BDF8', '#22D3EE', '#34D399'];
    const uiCards = [['chaos', 'alert', 'search-contact', 'blueprint'], ['blueprint', 'erp', 'aibot', 'dashboard-status'], ['dashboard-status', 'mobile', 'growth', 'search-contact']];
    const episodes = parsed.episodes.map((ep, ei) => ({
      episode: ei + 1,
      arc: `${marketObj.name.split(' ')[0]} Story • Ep ${ei + 1} of 3`,
      title: String(ep.title || `Episode ${ei + 1}`).slice(0, 80),
      caption: String(ep.caption || '').trim(),
      hashtags: Array.isArray(ep.hashtags) ? ep.hashtags.slice(0, 30) : [],
      scenes: (Array.isArray(ep.scenes) ? ep.scenes.slice(0, 4) : []).map((sc, si) => ({
        badge: String(sc.badge || `EP ${ei + 1} • SCENE ${si + 1}`).slice(0, 36),
        kicker: String(sc.kicker || marketObj.name).slice(0, 48),
        headline: String(sc.headline || ep.title || 'CodesNStack').slice(0, 68),
        detail: String(sc.detail || 'Custom ERPs, Web & Mobile Apps, AI Agents • codesnstack.com').slice(0, 120),
        speaker: String(sc.speaker || (si % 2 === 0 ? 'Client Founder' : 'Alex (CodesNStack Architect)')).slice(0, 48),
        voice: si % 2 === 0 ? marketObj.voice : 'en-US-AndrewNeural',
        cast: si === 0 ? marketObj.cast : si === 1 ? 'architect' : si === 2 ? 'robot' : 'winner',
        uiCard: uiCards[ei]?.[si] || 'dashboard-status',
        officeLayout: OFFICE_LAYOUTS.includes(sc.officeLayout)
          ? sc.officeLayout
          : OFFICE_LAYOUTS[(runSeed + ei + si) % OFFICE_LAYOUTS.length],
        bg: bgs[(ei + si) % bgs.length],
        accent: accents[(ei + si) % accents.length],
        speech: String(sc.speech || '').slice(0, 220),
      })),
    }));
    if (episodes.some((ep) => ep.scenes.length < 3 || ep.scenes.some((s) => !s.speech))) return null;
    return {
      id: `ai-${Date.now()}`,
      storyTitle: String(parsed.storyTitle).replace(/[<>:"/\\|?*]+/g, '').trim().slice(0, 60),
      market: marketObj.name,
      generatedBy: 'ai-dynamic',
      socialCaption: String(parsed.socialCaption || '').trim(),
      hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags : [],
      episodes,
    };
  } catch {
    return null;
  }
}

export async function generateDynamicStorySeries({ recentStories = [], seriesRuns = 0, env = process.env } = {}) {
  const runSeed = Math.abs(Number(seriesRuns) || 0);
  const marketObj = MARKETS[runSeed % MARKETS.length];
  const featuredIssue = TRENDING_ISSUES[runSeed % TRENDING_ISSUES.length];
  const featuredOffice = OFFICE_LAYOUTS[runSeed % OFFICE_LAYOUTS.length];
  const avoidList = recentStories.slice(-12).map((s) => `- ${s}`).join('\n') || '- None yet';
  const prompt = `You are a top-notch principal Marketing UI/UX Video Creator, Brand Storyteller & Solutions Architect with 20+ years of expertise for CodesNStack (https://codesnstack.com, Muscat HQ at Oman Avenues Mall, WhatsApp +968-7419-8879, IG @codesnstack.ai, FB /CodesNStack, LinkedIn /company/codesnstack).
Create a BRAND-NEW, high-converting, realistic 3-episode single-store transformation story for market: ${marketObj.name}.
Center this story around the trending real-world problem: "${featuredIssue}" inside an office layout styled after "${featuredOffice}".
NEVER repeat any of these previous stories/titles:
${avoidList}

Expert Video & Storytelling Rules:
- Ep 1 (~30s): Hook immediately with the painful business chaos without software -> searching Google, inspecting codesnstack.com, and contacting +968-7419-8879.
- Ep 2 (~30s): Architecture audit + building Custom Web ERP, Mobile App, and 24/7 AI Chatbot with crisp UI/UX visualization cues.
- Ep 3 (~30s): Live User Analytics & Command Dashboard (+185% active users, 38.4% lead conversion, 99.98% uptime, 94% AI auto-resolved in 1.2s), 24/7 support, 0-to-hero scale, and strong CTA.
- Assign natural, lip-sync-friendly spoken lines (18-24 words per scene).
- Pick an "officeLayout" per scene from: ${OFFICE_LAYOUTS.join(', ')}.
- Include 25-30 relevant hashtags and engaging social captions mentioning codesnstack.com, +968-7419-8879, @codesnstack.ai.

Return STRICT JSON only:
{
  "storyTitle": "Unique Store Name 0 to Hero",
  "socialCaption": "Engaging multi-line caption for IG/FB/LinkedIn with CTA",
  "hashtags": ["#CodesNStack", "#CustomERP", "...25-30 tags..."],
  "episodes": [
    {
      "title": "Ep 1 title",
      "caption": "Ep 1 social caption",
      "scenes": [
        { "badge": "EP 1 • ...", "kicker": "...", "headline": "...", "detail": "...", "speaker": "...", "officeLayout": "${featuredOffice}", "speech": "18-24 natural spoken words" },
        { "badge": "EP 1 • ...", "kicker": "...", "headline": "...", "detail": "...", "speaker": "...", "officeLayout": "${featuredOffice}", "speech": "18-24 natural spoken words" },
        { "badge": "EP 1 • ...", "kicker": "...", "headline": "...", "detail": "...", "speaker": "...", "officeLayout": "muscat-glass-hq", "speech": "18-24 natural spoken words" },
        { "badge": "EP 1 • ...", "kicker": "...", "headline": "...", "detail": "...", "speaker": "...", "officeLayout": "muscat-glass-hq", "speech": "18-24 natural spoken words" }
      ]
    },
    { "title": "Ep 2 title", "caption": "Ep 2 social caption", "scenes": [ ...4 scenes... ] },
    { "title": "Ep 3 title", "caption": "Ep 3 social caption", "scenes": [ ...4 scenes... ] }
  ]
}`;

  const aiRes = await callExpertAi({
    prompt,
    temperature: 0.9,
    maxTokens: 2400,
    parseJson: (raw) => parseDynamicSeriesJson(raw, marketObj, runSeed),
    env,
  });

  if (aiRes.ok && aiRes.parsed) {
    return { ...aiRes.parsed, aiProvider: aiRes.provider };
  }
  const fallback = selectStorySeries(seriesRuns);
  return { ...fallback, generatedBy: 'pool-fallback', aiProvider: 'none' };
}

/**
 * Fallback pool when no free LLM API key is configured.
 */
export const STORY_SERIES_POOL = [
  {
    id: 'oman-muscat-retail',
    storyTitle: 'Al-Harthy Store Oman 0 to Hero',
    market: 'Oman (Muscat HQ)',
    episodes: [
      {
        episode: 1,
        arc: 'Oman Story • Ep 1 of 3 • The Problem',
        title: '47 Spreadsheets & Missed Muscat Orders',
        speaker: 'Tariq Al-Harthy (Omani Boss)',
        scenes: [
          {
            badge: 'EP 1 • WITHOUT SOFTWARE',
            kicker: 'Oman Retail & VAT Compliance',
            headline: '47 Spreadsheets. Zero Live Stock.',
            detail: 'Orders lived in paper notebooks, WhatsApp chats, and conflicting Excel files.',
            speaker: 'Tariq Al-Harthy (Omani Boss)',
            voice: 'en-GB-RyanNeural',
            cast: 'omani-boss',
            uiCard: 'chaos',
            bg: 'radial-gradient(circle at 20% 20%, #7F1D1D 0%, #3B0764 45%, #090D16 100%)',
            accent: '#FB7185',
            speech: 'Every morning at our Muscat store started the same way: searching forty seven spreadsheets and missed WhatsApp chats for one order.',
          },
          {
            badge: 'EP 1 • DAILY LOSSES',
            kicker: 'Double-Booked Inventory',
            headline: 'Two Buyers Claimed the Same Item',
            detail: 'Staff copy-pasted VAT invoices by hand while evening WhatsApp leads went cold.',
            speaker: 'Layla Al-Mansoor (Operations)',
            voice: 'en-GB-SoniaNeural',
            cast: 'arabic-client',
            uiCard: 'alert',
            bg: 'radial-gradient(circle at 75% 22%, #78350F 0%, #4C0519 48%, #070A12 100%)',
            accent: '#F59E0B',
            speech: 'Last week our store sold the same item twice, delayed VAT billing, and lost warm buyers because nobody replied after hours.',
          },
          {
            badge: 'EP 1 • SEARCH & CONTACT',
            kicker: 'Found codesnstack.com on Google',
            headline: 'Searched CodesNStack. Contacted Muscat HQ.',
            detail: 'Tariq reviewed codesnstack.com case studies and messaged +968-7419-8879.',
            speaker: 'Tariq Al-Harthy (Omani Boss)',
            voice: 'en-GB-RyanNeural',
            cast: 'omani-boss',
            uiCard: 'search-contact',
            bg: 'radial-gradient(circle at 28% 72%, #1E3A8A 0%, #312E81 48%, #04070E 100%)',
            accent: '#38BDF8',
            speech: 'We searched Google for custom ERP in Oman, reviewed codesnstack.com, and contacted their Oman Avenues Mall team right away.',
          },
          {
            badge: 'EP 1 • NEXT: THE BUILD',
            kicker: 'codesnstack.com • +968-7419-8879',
            headline: 'Watch Ep 2: Custom ERP & AI Build',
            detail: 'IG @codesnstack.ai • FB /CodesNStack • LinkedIn /company/codesnstack',
            speaker: 'Alex (CodesNStack Architect)',
            voice: 'en-US-AndrewNeural',
            cast: 'architect',
            uiCard: 'blueprint',
            bg: 'radial-gradient(circle at 78% 70%, #065F46 0%, #1E1B4B 52%, #040B09 100%)',
            accent: '#34D399',
            speech: 'Next in Episode Two: see how CodesNStack audited Al-Harthy Store and built their live Web ERP and AI agent.',
          },
        ],
      },
      {
        episode: 2,
        arc: 'Oman Story • Ep 2 of 3 • Custom Build',
        title: 'Web ERP, Mobile App & 24/7 AI Agent',
        scenes: [
          {
            badge: 'EP 2 • THE AUDIT',
            kicker: 'Muscat HQ Architecture Plan',
            headline: 'Mapped Every Store Handoff First',
            detail: 'POS checkout, warehouse stock, GCC VAT & WhatsApp leads in one blueprint.',
            speaker: 'Alex (CodesNStack Architect)',
            voice: 'en-US-AndrewNeural',
            cast: 'architect',
            uiCard: 'blueprint',
            bg: 'radial-gradient(circle at 22% 20%, #312E81 0%, #0F172A 55%, #05050B 100%)',
            accent: '#A78BFA',
            speech: 'Instead of forcing generic software, we mapped checkout, warehouse, and WhatsApp sales into one custom blueprint.',
          },
          {
            badge: 'EP 2 • CUSTOM WEB ERP',
            kicker: 'Zero Per-Seat Lock-In',
            headline: 'Tailored Store ERP + Driver App Built',
            detail: 'Real-time SKU sync, automated VAT invoicing & live driver dispatch.',
            speaker: 'Layla Al-Mansoor (Operations)',
            voice: 'en-GB-SoniaNeural',
            cast: 'arabic-client',
            uiCard: 'erp',
            bg: 'radial-gradient(circle at 76% 24%, #0E7490 0%, #1E1B4B 52%, #04070E 100%)',
            accent: '#22D3EE',
            speech: 'CodesNStack built our custom Web ERP and mobile app—so every sale updates stock, VAT invoices, and delivery status live.',
          },
          {
            badge: 'EP 2 • 24/7 AI AGENT',
            kicker: 'Instant Customer Engagement',
            headline: 'AI Chatbot Converts Leads in 1.2s',
            detail: 'Answers pricing & stock questions 24/7 on Website, Instagram & WhatsApp.',
            speaker: 'Alex (CodesNStack Architect)',
            voice: 'en-US-AndrewNeural',
            cast: 'robot',
            uiCard: 'aibot',
            bg: 'radial-gradient(circle at 25% 75%, #0F766E 0%, #09152B 52%, #040910 100%)',
            accent: '#34D399',
            speech: 'Their AI assistant now answers customer questions in one point two seconds and syncs hot orders straight into the ERP.',
          },
          {
            badge: 'EP 2 • NEXT: ANALYTICS',
            kicker: 'codesnstack.com • +968-7419-8879',
            headline: 'Watch Ep 3: Live User Analytics & Scale',
            detail: 'IG @codesnstack.ai • FB /CodesNStack • LinkedIn /company/codesnstack',
            speaker: 'Tariq Al-Harthy (Omani Boss)',
            voice: 'en-GB-RyanNeural',
            cast: 'omani-boss',
            uiCard: 'dashboard-status',
            bg: 'radial-gradient(circle at 78% 72%, #065F46 0%, #0F172A 55%, #040B09 100%)',
            accent: '#38BDF8',
            speech: 'In Episode Three, see our live user analytics dashboard and multi-branch growth across Oman and the GCC.',
          },
        ],
      },
      {
        episode: 3,
        arc: 'Oman Story • Ep 3 of 3 • 0 to Hero',
        title: 'Live User Analytics & GCC Scale',
        scenes: [
          {
            badge: 'EP 3 • USER ANALYTICS',
            kicker: 'Real-Time Command Center',
            headline: '+185% Active Users. 99.98% Uptime.',
            detail: 'Live revenue, 38.4% lead conversion & 94% AI auto-resolution on one screen.',
            speaker: 'Tariq Al-Harthy (Omani Boss)',
            voice: 'en-GB-RyanNeural',
            cast: 'omani-boss',
            uiCard: 'dashboard-status',
            bg: 'radial-gradient(circle at 20% 20%, #0E7490 0%, #1E1B4B 52%, #05050B 100%)',
            accent: '#22D3EE',
            speech: 'Today our store runs on one live dashboard: one hundred eighty five percent more active users and thirty eight percent lead conversion.',
          },
          {
            badge: 'EP 3 • 24/7 SUPPORT',
            kicker: 'Dedicated Human Engineers',
            headline: 'Always-On Monitoring & Upgrades',
            detail: 'Zero-downtime releases backing Oman, UAE, Pakistan, UK & USA teams.',
            speaker: 'Alex (CodesNStack Architect)',
            voice: 'en-US-AndrewNeural',
            cast: 'architect',
            uiCard: 'mobile',
            bg: 'radial-gradient(circle at 76% 24%, #1D4ED8 0%, #0F172A 55%, #04070E 100%)',
            accent: '#60A5FA',
            speech: 'Whenever Al-Harthy Store launches a new branch, our engineers monitor uptime and ship new features with zero downtime.',
          },
          {
            badge: 'EP 3 • 0 TO HERO',
            kicker: 'Oman • UAE • Pakistan • USA',
            headline: '3x Faster Fulfillment. Zero Chaos.',
            detail: 'Custom ERPs, Odoo, Shopify, WordPress & AI Agents • codesnstack.com',
            speaker: 'Layla Al-Mansoor (Operations)',
            voice: 'en-GB-SoniaNeural',
            cast: 'winner',
            uiCard: 'growth',
            bg: 'radial-gradient(circle at 26% 74%, #047857 0%, #0F172A 55%, #040810 100%)',
            accent: '#34D399',
            speech: 'We grew from one chaotic shop into a top-selling regional brand with automated sales twenty four seven.',
          },
          {
            badge: 'EP 3 • BOOK AUDIT',
            kicker: 'codesnstack.com • +968-7419-8879',
            headline: 'Start Your 0-to-Hero Upgrade Today',
            detail: 'IG @codesnstack.ai • FB /CodesNStack • LinkedIn /company/codesnstack',
            speaker: 'Tariq Al-Harthy (Omani Boss)',
            voice: 'en-GB-RyanNeural',
            cast: 'winner',
            uiCard: 'search-contact',
            bg: 'radial-gradient(circle at 78% 72%, #065F46 0%, #1E1B4B 52%, #040B09 100%)',
            accent: '#38BDF8',
            speech: 'Visit codesnstack.com or message +968-7419-8879 on WhatsApp to book your free architecture audit today.',
          },
        ],
      },
    ],
  },
  {
    id: 'uae-dubai-omnichannel',
    storyTitle: 'GulfCare Dubai Store 0 to Hero',
    market: 'UAE (Dubai & Abu Dhabi)',
    episodes: [
      {
        episode: 1,
        arc: 'UAE Story • Ep 1 of 3 • The Problem',
        title: 'Lost Instagram DMs & Disconnected Dubai Branches',
        scenes: [
          {
            badge: 'EP 1 • TRENDING PAIN',
            kicker: 'UAE Omnichannel Retail',
            headline: 'High Ad Spend. Slow DM Replies.',
            detail: 'Dubai shoppers messaged on Instagram & WhatsApp at night—and bought elsewhere.',
            speaker: 'Layla Al-Mansoor (UAE Director)',
            voice: 'en-GB-SoniaNeural',
            cast: 'arabic-client',
            uiCard: 'chaos',
            bg: 'radial-gradient(circle at 22% 20%, #581C87 0%, #1E1B4B 50%, #05050B 100%)',
            accent: '#F472B6',
            speech: 'Our Dubai ads brought hundreds of Instagram and WhatsApp inquiries every night, but slow manual replies cost us half our sales.',
          },
          {
            badge: 'EP 1 • SEARCH & CONTACT',
            kicker: 'Analyzed codesnstack.com',
            headline: 'Tested Bilingual AI & Booked Audit',
            detail: 'Layla searched CodesNStack, inspected live Shopify + ERP demos, and reached out.',
            speaker: 'Layla Al-Mansoor (UAE Director)',
            voice: 'en-GB-SoniaNeural',
            cast: 'arabic-client',
            uiCard: 'search-contact',
            bg: 'radial-gradient(circle at 76% 24%, #1E3A8A 0%, #0F172A 55%, #04070E 100%)',
            accent: '#38BDF8',
            speech: 'I searched Google for AI retail automation in the UAE, tested codesnstack.com, and contacted their engineers the same afternoon.',
          },
          {
            badge: 'EP 1 • THE PLAN',
            kicker: 'Shopify + Custom ERP + AI',
            headline: 'Unified Branches & Instant Booking',
            detail: 'Real-time stock across Dubai & Abu Dhabi with 24/7 AI lead qualification.',
            speaker: 'Alex (CodesNStack Architect)',
            voice: 'en-US-AndrewNeural',
            cast: 'architect',
            uiCard: 'blueprint',
            bg: 'radial-gradient(circle at 26% 74%, #0E7490 0%, #0F172A 55%, #040810 100%)',
            accent: '#22D3EE',
            speech: 'We mapped Layla’s five UAE branches into one custom Web ERP, Shopify sync, and bilingual AI sales assistant.',
          },
          {
            badge: 'EP 1 • NEXT EPISODE',
            kicker: 'codesnstack.com • +968-7419-8879',
            headline: 'Watch Ep 2: Live AI & Dashboard Build',
            detail: 'IG @codesnstack.ai • FB /CodesNStack • LinkedIn /company/codesnstack',
            speaker: 'Layla Al-Mansoor (UAE Director)',
            voice: 'en-GB-SoniaNeural',
            cast: 'winner',
            uiCard: 'dashboard-status',
            bg: 'radial-gradient(circle at 78% 72%, #065F46 0%, #0F172A 55%, #040B09 100%)',
            accent: '#34D399',
            speech: 'Follow for Episode Two to see how our live analytics and AI chatbot turned ad clicks into booked orders.',
          },
        ],
      },
      {
        episode: 2,
        arc: 'UAE Story • Ep 2 of 3 • Custom Build',
        title: 'Bilingual AI Agent & Multi-Branch ERP',
        scenes: [
          {
            badge: 'EP 2 • LIVE BUILD',
            kicker: 'Custom Web Portal + Mobile',
            headline: 'Zero Per-Seat Fees Across 5 Branches',
            detail: 'Dubai & Abu Dhabi inventory, staff permissions & invoicing synced live.',
            speaker: 'Alex (CodesNStack Architect)',
            voice: 'en-US-AndrewNeural',
            cast: 'architect',
            uiCard: 'erp',
            bg: 'radial-gradient(circle at 22% 20%, #1D4ED8 0%, #0F172A 55%, #05050B 100%)',
            accent: '#60A5FA',
            speech: 'We connected all five UAE branches with zero per-seat SaaS fees and instant Arabic and English customer workflows.',
          },
          {
            badge: 'EP 2 • AI ENGAGEMENT',
            kicker: 'WhatsApp & Instagram AI',
            headline: '24/7 AI Qualifies & Books in 1.2s',
            detail: 'Instant product recommendations, payment links & CRM updates.',
            speaker: 'Layla Al-Mansoor (UAE Director)',
            voice: 'en-GB-SoniaNeural',
            cast: 'robot',
            uiCard: 'aibot',
            bg: 'radial-gradient(circle at 76% 24%, #0F766E 0%, #09152B 55%, #04070E 100%)',
            accent: '#34D399',
            speech: 'Now our AI assistant replies on Instagram and WhatsApp in one point two seconds and books orders automatically.',
          },
          {
            badge: 'EP 2 • USER ANALYTICS',
            kicker: 'Real-Time Marketing ROI',
            headline: '2.8x Higher Checkout Conversion',
            detail: 'Track ad-to-order attribution, active users & branch revenue live.',
            speaker: 'Alex (CodesNStack Architect)',
            voice: 'en-US-AndrewNeural',
            cast: 'architect',
            uiCard: 'dashboard-status',
            bg: 'radial-gradient(circle at 25% 75%, #312E81 0%, #09152B 55%, #040910 100%)',
            accent: '#A78BFA',
            speech: 'With live user analytics built right into the dashboard, Layla sees every ad campaign’s exact conversion rate.',
          },
          {
            badge: 'EP 2 • NEXT: SCALE',
            kicker: 'codesnstack.com • +968-7419-8879',
            headline: 'Watch Ep 3: 0 to Hero GCC Expansion',
            detail: 'IG @codesnstack.ai • FB /CodesNStack • LinkedIn /company/codesnstack',
            speaker: 'Layla Al-Mansoor (UAE Director)',
            voice: 'en-GB-SoniaNeural',
            cast: 'winner',
            uiCard: 'growth',
            bg: 'radial-gradient(circle at 78% 72%, #065F46 0%, #0F172A 55%, #040B09 100%)',
            accent: '#34D399',
            speech: 'Visit codesnstack.com to see how we help UAE brands convert more leads twenty four seven.',
          },
        ],
      },
      {
        episode: 3,
        arc: 'UAE Story • Ep 3 of 3 • 0 to Hero',
        title: 'From Missed DMs to #1 GCC Omnichannel Brand',
        scenes: [
          {
            badge: 'EP 3 • FULL DASHBOARD',
            kicker: 'Dubai Command Center',
            headline: '94% AI Resolution. Zero Lost Leads.',
            detail: 'Every inquiry captured, scored & fulfilled across UAE & Oman.',
            speaker: 'Layla Al-Mansoor (UAE Director)',
            voice: 'en-GB-SoniaNeural',
            cast: 'arabic-client',
            uiCard: 'dashboard-status',
            bg: 'radial-gradient(circle at 20% 20%, #0E7490 0%, #1E1B4B 52%, #05050B 100%)',
            accent: '#22D3EE',
            speech: 'Ninety four percent of routine buyer questions are resolved instantly by our AI agent while staff focus on VIP clients.',
          },
          {
            badge: 'EP 3 • 24/7 SUPPORT',
            kicker: 'Cloud DevOps & Care',
            headline: 'Peak Sale Traffic? Zero Slowdowns.',
            detail: 'Dedicated engineers keep checkout fast during Ramadan & White Friday.',
            speaker: 'Alex (CodesNStack Architect)',
            voice: 'en-US-AndrewNeural',
            cast: 'architect',
            uiCard: 'mobile',
            bg: 'radial-gradient(circle at 76% 24%, #1D4ED8 0%, #0F172A 55%, #04070E 100%)',
            accent: '#60A5FA',
            speech: 'Even during peak shopping weekends, our cloud architecture scales automatically with ninety nine point nine eight percent uptime.',
          },
          {
            badge: 'EP 3 • 0 TO HERO',
            kicker: 'UAE • Oman • UK • USA',
            headline: '2.8x Revenue Growth in 90 Days',
            detail: 'Custom ERPs, Shopify, Mobile Apps & AI • codesnstack.com',
            speaker: 'Layla Al-Mansoor (UAE Director)',
            voice: 'en-GB-SoniaNeural',
            cast: 'winner',
            uiCard: 'growth',
            bg: 'radial-gradient(circle at 26% 74%, #047857 0%, #0F172A 55%, #040810 100%)',
            accent: '#34D399',
            speech: 'CodesNStack turned our disconnected stores into a high-converting omnichannel machine.',
          },
          {
            badge: 'EP 3 • CONTACT US',
            kicker: 'codesnstack.com • +968-7419-8879',
            headline: 'Book Your Free Growth Audit Today',
            detail: 'IG @codesnstack.ai • FB /CodesNStack • LinkedIn /company/codesnstack',
            speaker: 'Alex (CodesNStack Architect)',
            voice: 'en-US-AndrewNeural',
            cast: 'winner',
            uiCard: 'search-contact',
            bg: 'radial-gradient(circle at 78% 72%, #065F46 0%, #1E1B4B 52%, #040B09 100%)',
            accent: '#38BDF8',
            speech: 'Visit codesnstack.com or message +968-7419-8879 on WhatsApp to start your custom build.',
          },
        ],
      },
    ],
  },
  {
    id: 'pakistan-export-factory',
    storyTitle: 'Crescent Exports Pakistan 0 to Hero',
    market: 'Pakistan (Lahore & Karachi)',
    episodes: [
      {
        episode: 1,
        arc: 'Pakistan Story • Ep 1 of 3 • The Problem',
        title: 'Factory Delays & Lost Global Export Buyers',
        scenes: [
          {
            badge: 'EP 1 • WITHOUT SOFTWARE',
            kicker: 'Pakistan Manufacturing & Exports',
            headline: 'Scattered Factory Sheets. Late Containers.',
            detail: 'Production batches, export invoices & US/UK buyer quotes lived in silos.',
            speaker: 'Bilal Ahmed (Pakistani Founder)',
            voice: 'en-AU-WilliamMultilingualNeural',
            cast: 'pakistani-client',
            uiCard: 'chaos',
            bg: 'radial-gradient(circle at 20% 20%, #7F1D1D 0%, #1E1B4B 50%, #05050B 100%)',
            accent: '#FB7185',
            speech: 'Our factory in Pakistan built world-class products, but manual spreadsheets caused shipment delays and lost international buyers.',
          },
          {
            badge: 'EP 1 • SEARCH & CONTACT',
            kicker: 'Found codesnstack.com on Google',
            headline: 'Verified ERP Case Studies & Contacted Team',
            detail: 'Bilal explored codesnstack.com, checked Odoo & Custom ERP results, and booked a call.',
            speaker: 'Bilal Ahmed (Pakistani Founder)',
            voice: 'en-AU-WilliamMultilingualNeural',
            cast: 'pakistani-client',
            uiCard: 'search-contact',
            bg: 'radial-gradient(circle at 76% 24%, #1E3A8A 0%, #0F172A 55%, #04070E 100%)',
            accent: '#38BDF8',
            speech: 'I found codesnstack.com on Google, reviewed their export ERP case studies, and contacted their engineering team right away.',
          },
          {
            badge: 'EP 1 • ARCHITECTURE',
            kicker: 'Factory-to-Port Blueprint',
            headline: 'Live Production, CRM & AI Quotes',
            detail: 'Multi-currency invoicing, container tracking & 24/7 international buyer AI chat.',
            speaker: 'Alex (CodesNStack Architect)',
            voice: 'en-US-AndrewNeural',
            cast: 'architect',
            uiCard: 'blueprint',
            bg: 'radial-gradient(circle at 26% 74%, #0E7490 0%, #0F172A 55%, #040810 100%)',
            accent: '#22D3EE',
            speech: 'We designed a custom factory-to-port Web ERP with automated buyer quotes and real-time shipment visibility.',
          },
          {
            badge: 'EP 1 • NEXT EPISODE',
            kicker: 'codesnstack.com • +968-7419-8879',
            headline: 'Watch Ep 2: Live ERP & AI Automation',
            detail: 'IG @codesnstack.ai • FB /CodesNStack • LinkedIn /company/codesnstack',
            speaker: 'Bilal Ahmed (Pakistani Founder)',
            voice: 'en-AU-WilliamMultilingualNeural',
            cast: 'winner',
            uiCard: 'dashboard-status',
            bg: 'radial-gradient(circle at 78% 72%, #065F46 0%, #0F172A 55%, #040B09 100%)',
            accent: '#34D399',
            speech: 'Follow for Episode Two to see how Bilal scaled into six export countries with zero spreadsheet chaos.',
          },
        ],
      },
      {
        episode: 2,
        arc: 'Pakistan Story • Ep 2 of 3 • Custom Build',
        title: 'Custom Export ERP & 24/7 AI Buyer Assistant',
        scenes: [
          {
            badge: 'EP 2 • CUSTOM ERP',
            kicker: 'Factory & Supply Chain Sync',
            headline: 'Live Batch Tracking & Export Docs',
            detail: 'Automated packing lists, multi-currency USD/OMR/AED/GBP billing & alerts.',
            speaker: 'Alex (CodesNStack Architect)',
            voice: 'en-US-AndrewNeural',
            cast: 'architect',
            uiCard: 'erp',
            bg: 'radial-gradient(circle at 22% 20%, #1D4ED8 0%, #0F172A 55%, #05050B 100%)',
            accent: '#60A5FA',
            speech: 'Every production batch now updates stock, packing lists, and export invoices in real time across USD, OMR, and GBP.',
          },
          {
            badge: 'EP 2 • AI QUOTE BOT',
            kicker: 'Winning US & EU Timezones',
            headline: 'AI Replies to Global Buyers in 1.2s',
            detail: 'No more missed US or European buyer RFQs while Lahore sleeps.',
            speaker: 'Bilal Ahmed (Pakistani Founder)',
            voice: 'en-AU-WilliamMultilingualNeural',
            cast: 'robot',
            uiCard: 'aibot',
            bg: 'radial-gradient(circle at 76% 24%, #0F766E 0%, #09152B 55%, #04070E 100%)',
            accent: '#34D399',
            speech: 'Even when US and European buyers message at three a.m., our AI agent sends instant quotes and books discovery calls.',
          },
          {
            badge: 'EP 2 • USER ANALYTICS',
            kicker: 'Export Pipeline Visibility',
            headline: '+310% Faster Buyer Response Speed',
            detail: 'Live RFQ conversion, factory utilization & shipment KPIs.',
            speaker: 'Alex (CodesNStack Architect)',
            voice: 'en-US-AndrewNeural',
            cast: 'architect',
            uiCard: 'dashboard-status',
            bg: 'radial-gradient(circle at 25% 75%, #312E81 0%, #09152B 55%, #040910 100%)',
            accent: '#A78BFA',
            speech: 'Live analytics show Bilal which export markets convert fastest and where every container stands.',
          },
          {
            badge: 'EP 2 • NEXT: SCALE',
            kicker: 'codesnstack.com • +968-7419-8879',
            headline: 'Watch Ep 3: Global Export Scale',
            detail: 'IG @codesnstack.ai • FB /CodesNStack • LinkedIn /company/codesnstack',
            speaker: 'Bilal Ahmed (Pakistani Founder)',
            voice: 'en-AU-WilliamMultilingualNeural',
            cast: 'winner',
            uiCard: 'growth',
            bg: 'radial-gradient(circle at 78% 72%, #065F46 0%, #0F172A 55%, #040B09 100%)',
            accent: '#34D399',
            speech: 'Visit codesnstack.com to automate your factory, CRM, and global sales pipeline.',
          },
        ],
      },
      {
        episode: 3,
        arc: 'Pakistan Story • Ep 3 of 3 • 0 to Hero',
        title: 'Exporting Worldwide Across 6 Countries',
        scenes: [
          {
            badge: 'EP 3 • GLOBAL SCALE',
            kicker: 'Pakistan • Oman • UAE • USA',
            headline: 'Top-Selling Exporter in 6 Countries',
            detail: 'Zero missed RFQs, automated export compliance & live analytics.',
            speaker: 'Bilal Ahmed (Pakistani Founder)',
            voice: 'en-AU-WilliamMultilingualNeural',
            cast: 'pakistani-client',
            uiCard: 'growth',
            bg: 'radial-gradient(circle at 20% 20%, #047857 0%, #0F172A 55%, #05050B 100%)',
            accent: '#34D399',
            speech: 'With CodesNStack powering our operations, we scaled exports into Oman, UAE, UK, and the USA with zero chaos.',
          },
          {
            badge: 'EP 3 • BOOK AUDIT',
            kicker: 'codesnstack.com • +968-7419-8879',
            headline: 'Ready to Scale Your Business?',
            detail: 'IG @codesnstack.ai • FB /CodesNStack • LinkedIn /company/codesnstack',
            speaker: 'Alex (CodesNStack Architect)',
            voice: 'en-US-AndrewNeural',
            cast: 'winner',
            uiCard: 'search-contact',
            bg: 'radial-gradient(circle at 78% 72%, #065F46 0%, #1E1B4B 52%, #040B09 100%)',
            accent: '#38BDF8',
            speech: 'Visit codesnstack.com or message +968-7419-8879 on WhatsApp to start your zero to hero build.',
          },
        ],
      },
    ],
  },
  {
    id: 'usa-b2b-automation',
    storyTitle: 'ApexFlow USA 0 to Hero',
    market: 'USA (B2B & SaaS)',
    episodes: [
      {
        episode: 1,
        arc: 'USA Story • Ep 1 of 3 • The Problem',
        title: 'Bloated SaaS Bills & Slow B2B Lead Speed',
        scenes: [
          {
            badge: 'EP 1 • USA B2B PAIN',
            kicker: 'Per-Seat SaaS Bloat',
            headline: '$4,200/mo in Disconnected Tools',
            detail: 'US teams paid for 9 separate apps while B2B leads waited 14 hours for a reply.',
            speaker: 'Marcus Vance (USA Founder)',
            voice: 'en-US-AndrewNeural',
            cast: 'us-client',
            uiCard: 'chaos',
            bg: 'radial-gradient(circle at 20% 20%, #7F1D1D 0%, #1E1B4B 50%, #05050B 100%)',
            accent: '#FB7185',
            speech: 'We were paying over four thousand dollars a month for nine disconnected tools—and B2B leads still waited fourteen hours for a reply.',
          },
          {
            badge: 'EP 1 • SEARCH & CONTACT',
            kicker: 'Found codesnstack.com',
            headline: 'Audited Custom ERP + AI Agents',
            detail: 'Marcus reviewed codesnstack.com and booked a 1-on-1 architecture call.',
            speaker: 'Marcus Vance (USA Founder)',
            voice: 'en-US-AndrewNeural',
            cast: 'us-client',
            uiCard: 'search-contact',
            bg: 'radial-gradient(circle at 76% 24%, #1E3A8A 0%, #0F172A 55%, #04070E 100%)',
            accent: '#38BDF8',
            speech: 'After finding codesnstack.com and seeing their custom ERP and AI agent builds, I booked an architecture audit immediately.',
          },
          {
            badge: 'EP 1 • NEXT: THE BUILD',
            kicker: 'codesnstack.com • +968-7419-8879',
            headline: 'One Owned Platform. Zero Seat Tax.',
            detail: 'IG @codesnstack.ai • FB /CodesNStack • LinkedIn /company/codesnstack',
            speaker: 'Alex (CodesNStack Architect)',
            voice: 'en-US-AvaMultilingualNeural',
            cast: 'architect',
            uiCard: 'dashboard-status',
            bg: 'radial-gradient(circle at 78% 72%, #065F46 0%, #1E1B4B 52%, #040B09 100%)',
            accent: '#34D399',
            speech: 'We replaced nine expensive tools with one owned Web ERP, live user analytics, and a twenty four seven AI sales qualifier.',
          },
        ],
      },
      {
        episode: 2,
        arc: 'USA Story • Ep 2 of 3 • Custom Build',
        title: 'AI Lead Qualification + Owned Web Portal',
        scenes: [
          {
            badge: 'EP 2 • AI SALES AGENT',
            kicker: 'Sub-2-Second Response',
            headline: '38.4% Lead-to-Demo Conversion',
            detail: 'AI qualifies B2B budgets, syncs CRM & books calendar slots automatically.',
            speaker: 'Alex (CodesNStack Architect)',
            voice: 'en-US-AvaMultilingualNeural',
            cast: 'robot',
            uiCard: 'aibot',
            bg: 'radial-gradient(circle at 25% 75%, #0F766E 0%, #09152B 55%, #040910 100%)',
            accent: '#34D399',
            speech: 'Our AI agent now qualifies inbound US leads in one point two seconds and books demos straight onto the sales calendar.',
          },
          {
            badge: 'EP 2 • USER ANALYTICS',
            kicker: 'Full Funnel Dashboard',
            headline: '+185% Active Users & Live ROI',
            detail: 'Real-time billing, onboarding & support metrics in one command center.',
            speaker: 'Marcus Vance (USA Founder)',
            voice: 'en-US-AndrewNeural',
            cast: 'us-client',
            uiCard: 'dashboard-status',
            bg: 'radial-gradient(circle at 76% 24%, #1D4ED8 0%, #0F172A 55%, #04070E 100%)',
            accent: '#60A5FA',
            speech: 'We cut software overhead by sixty percent while boosting active users and demo bookings every single week.',
          },
        ],
      },
      {
        episode: 3,
        arc: 'USA Story • Ep 3 of 3 • 0 to Hero',
        title: 'Global Scale With 24/7 Engineering Support',
        scenes: [
          {
            badge: 'EP 3 • 0 TO HERO',
            kicker: 'USA • UK • Oman • UAE • Pakistan',
            headline: '100% Owned Code. 24/7 Support.',
            detail: 'Custom ERPs, Web & Mobile Apps, Odoo & AI • codesnstack.com',
            speaker: 'Marcus Vance (USA Founder)',
            voice: 'en-US-AndrewNeural',
            cast: 'winner',
            uiCard: 'growth',
            bg: 'radial-gradient(circle at 26% 74%, #047857 0%, #0F172A 55%, #040810 100%)',
            accent: '#34D399',
            speech: 'CodesNStack gave us speed, ownership, and twenty four seven engineering support. Book your audit at codesnstack.com.',
          },
          {
            badge: 'EP 3 • CONTACT US',
            kicker: 'codesnstack.com • +968-7419-8879',
            headline: 'Start Your Custom Build Today',
            detail: 'IG @codesnstack.ai • FB /CodesNStack • LinkedIn /company/codesnstack',
            speaker: 'Alex (CodesNStack Architect)',
            voice: 'en-US-AvaMultilingualNeural',
            cast: 'winner',
            uiCard: 'search-contact',
            bg: 'radial-gradient(circle at 78% 72%, #065F46 0%, #1E1B4B 52%, #040B09 100%)',
            accent: '#38BDF8',
            speech: 'Visit codesnstack.com or message +968-7419-8879 on WhatsApp to transform your business today.',
          },
        ],
      },
    ],
  },
];

export function selectStorySeries(totalRuns = 0, explicitSeriesId = '') {
  if (explicitSeriesId) {
    const found = STORY_SERIES_POOL.find((s) => s.id === explicitSeriesId);
    if (found) return found;
  }
  const idx = Math.abs(Number(totalRuns) || 0) % STORY_SERIES_POOL.length;
  return STORY_SERIES_POOL[idx];
}

export const STORY_TITLE = STORY_SERIES_POOL[0].storyTitle;
export const STORY_EPISODES = STORY_SERIES_POOL[0].episodes;

export function selectEpisode(episodeArg, totalRuns = 0, explicitSeriesId = '') {
  const series = selectStorySeries(totalRuns, explicitSeriesId);
  if (Number.isInteger(episodeArg) && episodeArg >= 1 && episodeArg <= series.episodes.length) {
    return series.episodes[episodeArg - 1];
  }
  const idx = Math.abs(Number(totalRuns) || 0) % series.episodes.length;
  return series.episodes[idx];
}

import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const docsDir = path.join(root, 'docs');
const mdPath = path.join(docsDir, 'social-daily-posts.md');
const jsonPath = path.join(docsDir, 'social-daily-posts.json');
const today = new Date().toISOString().slice(0, 10);

const SOCIAL_PROMPT = `You are the senior brand strategist for CodesNStack (https://codesnstack.com) — a top-tier full-service software house.
Brand Identity: Logo https://codesnstack.com/logo.svg | Tagline: "SOFTWARE SERVICES" | Colors: Obsidian Navy #060913, Indigo #4F46E5, Cyan #06B6D4, Emerald #10B981.
Services: SaaS-based solutions, Custom & Low-Code ERPs (including Odoo & customizations), Mobile Apps (Android Kotlin, iOS Swift, Flutter), Web Apps & Websites (React.js, Next.js, JavaScript, .NET Core / MVC, PHP, Laravel), AI Chatbots & LLM Integrations, Server Management & Cloud, WordPress, and Shopify.
Markets: USA, UK, Germany, UAE, Oman, and Pakistan.

Create today's (${today}) software consultation social media posts as STRICT JSON (no markdown fences) with this exact shape:
{
  "theme": "Short campaign theme",
  "linkedin": "Professional B2B LinkedIn post (120-180 words) with clear ROI/consultation takeaway and 3-5 hashtags",
  "instagram": "Punchy visual Instagram caption (60-110 words) with consultation CTA (link in bio) and 6-8 hashtags",
  "facebook": "Friendly, conversion-focused Facebook post (80-130 words) inviting businesses to book a free software consultation and 3-5 hashtags"
}
Do NOT include raw phone numbers or WhatsApp links in the copy; point readers to https://codesnstack.com or our official helpline.`;

async function fetchWithTimeout(url, init, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function generateDailyPosts() {
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
  const openrouterKey = (process.env.OPENROUTER_API_KEY || '').trim();
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();

  const tryParseJson = (raw) => {
    const cleaned = String(raw || '')
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned);
    if (parsed.linkedin && parsed.instagram && parsed.facebook) return parsed;
    return null;
  };

  if (openaiKey) {
    try {
      const res = await fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
        body: JSON.stringify({
          model: process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini',
          messages: [{ role: 'user', content: SOCIAL_PROMPT }],
          temperature: 0.65,
          max_tokens: 900,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const parsed = tryParseJson(json?.choices?.[0]?.message?.content);
        if (parsed) return { provider: 'openai', ...parsed };
      }
    } catch {
      // Fall through to next provider
    }
  }

  if (openrouterKey) {
    try {
      const res = await fetchWithTimeout('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openrouterKey}` },
        body: JSON.stringify({
          model: process.env.OPENROUTER_CHAT_MODEL || 'openai/gpt-4o-mini',
          messages: [{ role: 'user', content: SOCIAL_PROMPT }],
          temperature: 0.65,
          max_tokens: 900,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const parsed = tryParseJson(json?.choices?.[0]?.message?.content);
        if (parsed) return { provider: 'openrouter', ...parsed };
      }
    } catch {
      // Fall through to next provider
    }
  }

  if (geminiKey) {
    try {
      const model = process.env.GEMINI_CHAT_MODEL || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: SOCIAL_PROMPT }] }],
          generationConfig: { temperature: 0.65, maxOutputTokens: 900 },
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const parsed = tryParseJson(json?.candidates?.[0]?.content?.parts?.[0]?.text);
        if (parsed) return { provider: 'gemini', ...parsed };
      }
    } catch {
      // Fall through to template
    }
  }

  return {
    provider: 'template-fallback',
    theme: 'Custom ERP vs. Low-Code Strategy Consultation',
    linkedin:
      'Choosing between a Custom ERP (.NET Core / React / Laravel) and a Low-Code platform (Odoo / Shopify / WordPress) can decide how fast your business scales.\n\nAt CodesNStack, our senior architects help teams across the USA, UK, Germany, UAE, Oman, and Pakistan map workflows, calculate ROI, and launch scalable SaaS, web, mobile, and AI-powered solutions without bloat.\n\nBook a strategic software consultation at https://codesnstack.com\n\n#SoftwareConsultation #CustomERP #Odoo #AIAutomation #CodesNStack',
    instagram:
      'Building a new website, app, or ERP? Start with the right architecture—not guesswork.\n\nFrom Custom SaaS & Mobile Apps (iOS/Android) to WordPress, Shopify, Odoo & AI Chatbots, CodesNStack turns ideas into scalable digital products.\n\nBook your consultation via the link in bio or visit codesnstack.com.\n\n#CodesNStack #SoftwareDevelopment #MobileApps #WebDevelopment #OdooERP #Shopify #WordPress #AIChatbot',
    facebook:
      'Thinking about launching a custom ERP, web app, mobile app (Android/iOS), or upgrading your WordPress/Shopify/Odoo store?\n\nOur senior engineering team at CodesNStack offers tailored software consultations for businesses in the USA, UK, Germany, UAE, Oman, and Pakistan—covering SaaS, AI automation, cloud management, and full-stack delivery.\n\nVisit https://codesnstack.com to start your consultation today!\n\n#CodesNStack #SoftwareConsultation #ERP #WebApps #MobileApps',
  };
}

async function publishToFacebook(message) {
  const pageId = (process.env.FACEBOOK_PAGE_ID || '').trim();
  const token = (process.env.FACEBOOK_PAGE_ACCESS_TOKEN || process.env.META_SYSTEM_USER_TOKEN || '').trim();
  const version = (process.env.META_GRAPH_VERSION || 'v20.0').trim();
  if (!pageId || !token) return { status: 'skipped', reason: 'Missing FACEBOOK_PAGE_ID or META_SYSTEM_USER_TOKEN' };

  try {
    const res = await fetchWithTimeout(
      `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(pageId)}/feed`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, access_token: token }),
      }
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { status: 'failed', reason: json?.error?.message || `HTTP ${res.status}` };
    return { status: 'published', id: json.id };
  } catch (err) {
    return { status: 'failed', reason: err?.message || 'Network error' };
  }
}

async function publishToInstagram(caption) {
  const pageId = (process.env.FACEBOOK_PAGE_ID || '').trim();
  let igId = (process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID || '').trim();
  const token = (process.env.INSTAGRAM_ACCESS_TOKEN || process.env.FACEBOOK_PAGE_ACCESS_TOKEN || process.env.META_SYSTEM_USER_TOKEN || '').trim();
  const imageUrl = (process.env.SOCIAL_DEFAULT_IMAGE_URL || '').trim();
  const version = (process.env.META_GRAPH_VERSION || 'v20.0').trim();

  if (!token || !imageUrl) {
    return { status: 'skipped', reason: 'Missing META_SYSTEM_USER_TOKEN or public SOCIAL_DEFAULT_IMAGE_URL (required by Instagram API)' };
  }

  try {
    if (!igId && pageId) {
      const lookup = await fetchWithTimeout(
        `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(pageId)}?fields=instagram_business_account&access_token=${encodeURIComponent(token)}`
      );
      if (lookup.ok) {
        const lj = await lookup.json();
        igId = String(lj?.instagram_business_account?.id || '').trim();
      }
    }
    if (!igId) return { status: 'skipped', reason: 'Could not resolve INSTAGRAM_BUSINESS_ACCOUNT_ID' };

    const createRes = await fetchWithTimeout(
      `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(igId)}/media`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image_url: imageUrl, caption, access_token: token }),
      }
    );
    const created = await createRes.json().catch(() => ({}));
    if (!createRes.ok || !created.id) {
      return { status: 'failed', reason: created?.error?.message || `Media container HTTP ${createRes.status}` };
    }

    const pubRes = await fetchWithTimeout(
      `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(igId)}/media_publish`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creation_id: created.id, access_token: token }),
      }
    );
    const pub = await pubRes.json().catch(() => ({}));
    if (!pubRes.ok) return { status: 'failed', reason: pub?.error?.message || `Publish HTTP ${pubRes.status}` };
    return { status: 'published', id: pub.id };
  } catch (err) {
    return { status: 'failed', reason: err?.message || 'Network error' };
  }
}

async function publishToLinkedIn(text) {
  const token = (process.env.LINKEDIN_ACCESS_TOKEN || '').trim();
  const orgUrn = (process.env.LINKEDIN_ORG_URN || '').trim();
  if (!token || !orgUrn) {
    return { status: 'skipped', reason: 'Missing LINKEDIN_ACCESS_TOKEN or LINKEDIN_ORG_URN' };
  }

  try {
    const res = await fetchWithTimeout('https://api.linkedin.com/v2/ugcPosts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify({
        author: orgUrn,
        lifecycleState: 'PUBLISHED',
        specificContent: {
          'com.linkedin.ugc.ShareContent': {
            shareCommentary: { text },
            shareMediaCategory: 'NONE',
          },
        },
        visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' },
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { status: 'failed', reason: json?.message || `HTTP ${res.status}` };
    return { status: 'published', id: json.id };
  } catch (err) {
    return { status: 'failed', reason: err?.message || 'Network error' };
  }
}

const posts = await generateDailyPosts();
const shouldPublish = process.argv.includes('--publish') || process.env.SOCIAL_AUTO_PUBLISH === 'true';

const publishResults = shouldPublish
  ? {
      facebook: await publishToFacebook(posts.facebook),
      instagram: await publishToInstagram(posts.instagram),
      linkedin: await publishToLinkedIn(posts.linkedin),
    }
  : {
      facebook: { status: 'draft_only' },
      instagram: { status: 'draft_only' },
      linkedin: { status: 'draft_only' },
    };

const record = { date: today, ...posts, publishResults };
fs.mkdirSync(docsDir, { recursive: true });
fs.writeFileSync(jsonPath, JSON.stringify(record, null, 2), 'utf8');

const markdown = `# CodesNStack Daily Social Posts (${today})

_Theme:_ **${posts.theme}**  
_Generated by:_ \`${posts.provider}\`

## LinkedIn (${publishResults.linkedin.status})
${posts.linkedin}

## Instagram (${publishResults.instagram.status})
${posts.instagram}

## Facebook (${publishResults.facebook.status})
${posts.facebook}
`;

fs.writeFileSync(mdPath, markdown, 'utf8');

async function generatePlatformImage(platform, theme, outPath, fallbackPath) {
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
  const size = platform === 'instagram' ? '1024x1024' : '1536x1024';
  const prompt = [
    `Modern dark-mode SaaS promotional banner for CodesNStack ("SOFTWARE SERVICES") for ${platform.toUpperCase()}.`,
    `Theme: ${theme}.`,
    'Color palette: deep Obsidian Navy #060913 background, subtle Indigo #4F46E5 and Cyan #06B6D4 glowing accents, Emerald #10B981 highlight.',
    'Style: crisp executive B2B design, minimalist isometric 3D glass layers inspired by stacked code blocks, high contrast, generous negative space, no tiny unreadable text.',
  ].join(' ');

  if (openaiKey && process.env.SOCIAL_GENERATE_IMAGES !== 'false') {
    try {
      const res = await fetchWithTimeout(
        'https://api.openai.com/v1/images/generations',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1',
            prompt,
            size,
            n: 1,
          }),
        },
        45000
      );
      if (res.ok) {
        const json = await res.json();
        const b64 = json?.data?.[0]?.b64_json;
        if (b64) {
          fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
          return { generated: true, file: path.basename(outPath), source: 'openai' };
        }
        const imgUrl = json?.data?.[0]?.url;
        if (imgUrl) {
          const imgRes = await fetchWithTimeout(imgUrl, {}, 20000);
          if (imgRes.ok) {
            const arr = await imgRes.arrayBuffer();
            fs.writeFileSync(outPath, Buffer.from(arr));
            return { generated: true, file: path.basename(outPath), source: 'openai-url' };
          }
        }
      }
    } catch (err) {
      console.warn(`[social-daily] Image generation skipped for ${platform}:`, err?.message || err);
    }
  }

  if (fs.existsSync(fallbackPath)) {
    const fallbackOut = outPath.replace(/\.png$/i, '.jpg');
    fs.copyFileSync(fallbackPath, fallbackOut);
    return { generated: false, file: path.basename(fallbackOut), source: 'branded-fallback' };
  }
  return { generated: false, file: null, source: 'none' };
}

// Save platform-specific ready-to-post folders under social-media/<platform>/<YYYY-MM-DD>/
const mediaResults = {};
for (const platform of ['linkedin', 'instagram', 'facebook']) {
  const pDir = path.join(root, 'social-media', platform);
  const dateDir = path.join(pDir, today);
  fs.mkdirSync(dateDir, { recursive: true });

  const fallbackImg = path.join(pDir, `codesnstack-${platform}.jpg`);
  const generatedImgPath = path.join(dateDir, `codesnstack-${platform}-${today}.png`);
  const imgInfo = await generatePlatformImage(platform, posts.theme, generatedImgPath, fallbackImg);
  mediaResults[platform] = imgInfo;

  const relImagePath = imgInfo.file
    ? `social-media/${platform}/${today}/${imgInfo.file}`
    : `social-media/${platform}/codesnstack-${platform}.jpg`;

  const content = `# CodesNStack ${platform.toUpperCase()} Post (${today})

_Theme:_ **${posts.theme}**  
_Status:_ \`${publishResults[platform].status}\`  
_Image:_ \`${relImagePath}\` (${imgInfo.source})

---

${posts[platform]}
`;
  fs.writeFileSync(path.join(dateDir, 'post.md'), content, 'utf8');
  fs.writeFileSync(
    path.join(dateDir, 'post.json'),
    JSON.stringify(
      {
        date: today,
        platform,
        theme: posts.theme,
        provider: posts.provider,
        status: publishResults[platform].status,
        image: relImagePath,
        imageSource: imgInfo.source,
        caption: posts[platform],
      },
      null,
      2
    ),
    'utf8'
  );
  fs.writeFileSync(path.join(pDir, 'latest.md'), content, 'utf8');
}

// Optional: Send daily social posts summary & image links to Admin WhatsApp
const waToken = (process.env.WHATSAPP_ACCESS_TOKEN || process.env.META_SYSTEM_USER_TOKEN || '').trim();
const waPhoneId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
const waAdmin = (process.env.WHATSAPP_ADMIN_NUMBER || '96874198879').replace(/[^\d]/g, '');
const waVersion = (process.env.META_GRAPH_VERSION || 'v20.0').trim();

if (waToken && waPhoneId && waAdmin) {
  const waText = [
    `CodesNStack Daily Social Kit (${today})`,
    `Theme: ${posts.theme}`,
    '',
    `LinkedIn (${publishResults.linkedin.status}):`,
    posts.linkedin.slice(0, 260),
    '',
    `Instagram (${publishResults.instagram.status}):`,
    posts.instagram.slice(0, 240),
    '',
    `Facebook (${publishResults.facebook.status}):`,
    posts.facebook.slice(0, 240),
    '',
    'Manual download folder:',
    `https://github.com/Taha-0697/CodesNStack-Website/tree/main/social-media`,
  ].join('\n');

  try {
    const waRes = await fetchWithTimeout(
      `https://graph.facebook.com/${encodeURIComponent(waVersion)}/${encodeURIComponent(waPhoneId)}/messages`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${waToken}`,
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: `+${waAdmin}`,
          type: 'text',
          text: { body: waText.slice(0, 3500) },
        }),
      }
    );
    console.log(`WhatsApp social kit notification: HTTP ${waRes.status}`);
  } catch (err) {
    console.warn('WhatsApp social kit notification skipped:', err?.message || err);
  }
}

console.log(`Saved daily social posts to docs/social-daily-posts.md and social-media/<platform>/${today}/ (provider: ${posts.provider})`);
console.log('Media results:', JSON.stringify(mediaResults));
console.log('Publish status:', JSON.stringify(publishResults));

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { uploadToNeonStorage } from './storage.js';

export interface CapturedScreenshotsResult {
  success: boolean;
  url: string;
  coverImage: string;
  galleryImages: string[];
  title?: string;
  description?: string;
  shortDesc?: string;
  caseStudy?: string;
  techStack?: string[];
  source: string;
}

function isBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, a, b] = ipv4Match.map(Number);
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }

  return false;
}

function normalizeAndValidateTargetUrl(rawUrl: string): URL {
  let trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    throw new Error('Please enter a valid Project Website URL.');
  }
  if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Invalid website URL format.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS URLs are supported.');
  }

  if (!parsed.hostname || !parsed.hostname.includes('.') || isBlockedHost(parsed.hostname)) {
    throw new Error('Cannot capture screenshots from local or private network addresses.');
  }

  return parsed;
}

function extFromContentType(contentType: string, fallbackUrl = ''): string {
  const ct = (contentType || '').toLowerCase();
  if (ct.includes('png')) return 'png';
  if (ct.includes('webp')) return 'webp';
  if (ct.includes('jpeg') || ct.includes('jpg')) return 'jpg';
  if (ct.includes('svg')) return 'svg';
  const clean = fallbackUrl.split('?')[0].toLowerCase();
  if (clean.endsWith('.png')) return 'png';
  if (clean.endsWith('.webp')) return 'webp';
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'jpg';
  return 'png';
}

function hasS3Config(): boolean {
  return Boolean(
    process.env.AWS_ENDPOINT_URL_S3 &&
      process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY,
  );
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  );
}

function detectTechStack(html: string, headers: Headers, targetUrl: string): string[] {
  const detected = new Set<string>();
  const lower = html.toLowerCase();
  const serverHeader = (headers.get('server') || '').toLowerCase();
  const poweredBy = (headers.get('x-powered-by') || '').toLowerCase();

  if (lower.includes('_next/static') || lower.includes('__next_data__') || poweredBy.includes('next.js')) {
    detected.add('Next.js');
    detected.add('React');
  } else if (lower.includes('react') || lower.includes('data-reactroot')) {
    detected.add('React');
  }

  if (lower.includes('/assets/index-') || lower.includes('type="module"') || lower.includes('vite')) {
    detected.add('TypeScript');
  }
  if (lower.includes('_nuxt/') || lower.includes('__nuxt')) detected.add('Nuxt.js');
  if (lower.includes('ng-version') || lower.includes('angular')) detected.add('Angular');
  if (lower.includes('wp-content') || lower.includes('wp-includes')) detected.add('WordPress');
  if (lower.includes('cdn.shopify.com')) detected.add('Shopify');
  if (lower.includes('webflow.com') || lower.includes('w-mod-js')) detected.add('Webflow');
  if (lower.includes('astro-')) detected.add('Astro');

  if (lower.includes('tailwind') || /class="[^"]*\b(?:flex|grid|bg-slate|text-slate|px-\d|py-\d)\b/.test(lower)) {
    detected.add('Tailwind CSS');
  }
  if (lower.includes('bootstrap')) detected.add('Bootstrap');

  if (headers.has('x-vercel-id') || serverHeader.includes('vercel')) detected.add('Vercel');
  if (headers.has('cf-ray') || serverHeader.includes('cloudflare')) detected.add('Cloudflare');
  if (headers.has('x-nf-request-id') || serverHeader.includes('netlify')) detected.add('Netlify');
  if (lower.includes('amazonaws.com') || lower.includes('cloudfront.net')) detected.add('AWS Cloud');

  if (lower.includes('js.stripe.com')) detected.add('Stripe');
  if (lower.includes('googletagmanager.com') || lower.includes('gtag(')) detected.add('Google Analytics');
  if (targetUrl.startsWith('https://')) detected.add('HTTPS / SSL');

  if (detected.size === 0) {
    detected.add('Modern Web Platform');
    detected.add('REST APIs');
    detected.add('Responsive UI');
  } else if (detected.size < 3) {
    detected.add('Responsive UI');
    detected.add('REST APIs');
  }

  return Array.from(detected).slice(0, 10);
}

interface ExtractedSiteMetadata {
  ogImages: string[];
  title?: string;
  description?: string;
  headings: string[];
  paragraphs: string[];
  techStack: string[];
}

async function extractSiteMetadata(targetUrl: string): Promise<ExtractedSiteMetadata> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
      },
    });
    if (!res.ok) return { ogImages: [], headings: [], paragraphs: [], techStack: [] };
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('text/html') && !ct.includes('application/xhtml')) {
      return { ogImages: [], headings: [], paragraphs: [], techStack: [] };
    }

    const html = (await res.text()).slice(0, 180000);
    const candidates: string[] = [];

    const metaImgRegex = /<meta\s+[^>]*?(?:property|name)=["'](?:og:image|og:image:secure_url|twitter:image|twitter:image:src)["'][^>]*?content=["']([^"']+)["'][^>]*>/gi;
    const metaImgRegexRev = /<meta\s+[^>]*?content=["']([^"']+)["'][^>]*?(?:property|name)=["'](?:og:image|og:image:secure_url|twitter:image|twitter:image:src)["'][^>]*>/gi;

    for (const regex of [metaImgRegex, metaImgRegexRev]) {
      let match: RegExpExecArray | null;
      while ((match = regex.exec(html)) !== null) {
        try {
          const resolved = new URL(match[1].trim(), targetUrl).toString();
          if (!candidates.includes(resolved)) candidates.push(resolved);
        } catch {
          // ignore malformed relative url
        }
      }
    }

    // Fallback to high-res apple-touch-icon or icon if no og:image/twitter:image was found
    if (candidates.length === 0) {
      const iconRegex = /<link\s+[^>]*?rel=["'](?:apple-touch-icon(?:-precomposed)?|icon)["'][^>]*?href=["']([^"']+)["'][^>]*>/gi;
      const iconRegexRev = /<link\s+[^>]*?href=["']([^"']+)["'][^>]*?rel=["'](?:apple-touch-icon(?:-precomposed)?|icon)["'][^>]*>/gi;
      for (const regex of [iconRegex, iconRegexRev]) {
        let match: RegExpExecArray | null;
        while ((match = regex.exec(html)) !== null) {
          try {
            const resolved = new URL(match[1].trim(), targetUrl).toString();
            if (!candidates.includes(resolved)) candidates.push(resolved);
          } catch {
            // ignore malformed relative url
          }
        }
      }
    }

    const extractMeta = (names: string[]): string | undefined => {
      for (const name of names) {
        const r1 = new RegExp(`<meta\\s+[^>]*?(?:property|name)=["']${name}["'][^>]*?content=["']([^"']+)["'][^>]*>`, 'i');
        const r2 = new RegExp(`<meta\\s+[^>]*?content=["']([^"']+)["'][^>]*?(?:property|name)=["']${name}["'][^>]*>`, 'i');
        const m = html.match(r1) || html.match(r2);
        if (m?.[1]?.trim()) return decodeHtmlEntities(m[1]);
      }
      return undefined;
    };

    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const title =
      extractMeta(['og:site_name', 'og:title', 'twitter:title']) ||
      (titleMatch ? decodeHtmlEntities(titleMatch[1]) : undefined);
    const description = extractMeta(['description', 'og:description', 'twitter:description']);

    const headings: string[] = [];
    const hRegex = /<h[12][^>]*>([\s\S]*?)<\/h[12]>/gi;
    let hm: RegExpExecArray | null;
    while ((hm = hRegex.exec(html)) !== null && headings.length < 6) {
      const txt = stripTags(hm[1]);
      if (txt.length >= 4 && txt.length <= 140 && !headings.includes(txt)) {
        headings.push(txt);
      }
    }

    const paragraphs: string[] = [];
    const pRegex = /<p[^>]*>([\s\S]*?)<\/p>/gi;
    let pm: RegExpExecArray | null;
    while ((pm = pRegex.exec(html)) !== null && paragraphs.length < 6) {
      const txt = stripTags(pm[1]);
      if (txt.length >= 40 && txt.length <= 450 && !paragraphs.includes(txt)) {
        paragraphs.push(txt);
      }
    }

    const techStack = detectTechStack(html, res.headers, targetUrl);

    return {
      ogImages: candidates.slice(0, 3),
      title,
      description,
      headings,
      paragraphs,
      techStack,
    };
  } catch {
    return { ogImages: [], headings: [], paragraphs: [], techStack: [] };
  } finally {
    clearTimeout(timer);
  }
}

function buildCaseStudy(
  host: string,
  title: string | undefined,
  shortDesc: string | undefined,
  meta: ExtractedSiteMetadata,
): string {
  const parts: string[] = [];
  const label = title || host;

  if (shortDesc) {
    parts.push(`${label} — ${shortDesc}`);
  }

  if (meta.headings.length > 0) {
    parts.push(`Key Capabilities & Architecture:\n• ${meta.headings.slice(0, 4).join('\n• ')}`);
  }

  const extraParagraphs = meta.paragraphs.filter((p) => p !== shortDesc).slice(0, 2);
  if (extraParagraphs.length > 0) {
    parts.push(extraParagraphs.join('\n\n'));
  }

  if (meta.techStack.length > 0) {
    parts.push(
      `Engineering Delivery: Production-hardened deployment on ${host} utilizing ${meta.techStack.join(', ')}.`,
    );
  }

  return parts.join('\n\n') || `Enterprise digital platform delivered for ${label} (${host}).`;
}

async function downloadAndSaveImage(imageUrl: string, slug: string, suffix: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(imageUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
        Accept: 'image/avif,image/webp,image/png,image/jpeg,image/*,*/*;q=0.8',
      },
    });
    if (!res.ok) return null;

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.toLowerCase().startsWith('image/')) return null;

    const arrayBuf = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    if (buffer.length < 1024 || buffer.length > 6 * 1024 * 1024) return null;

    const ext = extFromContentType(contentType, imageUrl);
    const hash = crypto.createHash('sha1').update(`${slug}-${suffix}-${Date.now()}`).digest('hex').slice(0, 8);
    const safeSlug = slug.replace(/[^a-z0-9-]/gi, '-').replace(/-+/g, '-').slice(0, 32) || 'site';
    const fileName = `${safeSlug}-${suffix}-${hash}.${ext}`;

    if (hasS3Config()) {
      try {
        return await uploadToNeonStorage(`captures/${fileName}`, buffer, contentType);
      } catch {
        // fall through
      }
    }

    if (!process.env.VERCEL) {
      try {
        const capturesDir = path.resolve(process.cwd(), 'public', 'uploads', 'captures');
        fs.mkdirSync(capturesDir, { recursive: true });
        fs.writeFileSync(path.join(capturesDir, fileName), buffer);
        return `/uploads/captures/${fileName}`;
      } catch {
        // fall through
      }
    }

    return imageUrl;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function captureWebsiteScreenshots(rawUrl: string): Promise<CapturedScreenshotsResult> {
  const parsed = normalizeAndValidateTargetUrl(rawUrl);
  const targetUrl = parsed.toString();
  const slug = parsed.hostname.replace(/^www\./i, '');

  const candidateUrls: Array<{ url: string; label: string }> = [];
  let pageTitle: string | undefined;
  let pageDescription: string | undefined;
  let source = 'microlink';

  // Run Microlink and direct HTML metadata extraction in parallel (stays inside Vercel 10s limit)
  const microPromise = (async () => {
    const microController = new AbortController();
    const microTimer = setTimeout(() => microController.abort(), 5000);
    try {
      const microEndpoint = `https://api.microlink.io/?url=${encodeURIComponent(targetUrl)}&screenshot=true&meta=true`;
      const microRes = await fetch(microEndpoint, { signal: microController.signal });
      if (microRes.ok) {
        const microJson: any = await microRes.json();
        if (microJson?.status === 'success' && microJson?.data) {
          return microJson.data;
        }
      }
    } catch {
      // fallback handled below
    } finally {
      clearTimeout(microTimer);
    }
    return null;
  })();

  const [microData, siteMeta] = await Promise.all([microPromise, extractSiteMetadata(targetUrl)]);

  if (microData) {
    pageTitle = microData.title || undefined;
    pageDescription = microData.description || undefined;
    if (microData.screenshot?.url) {
      candidateUrls.push({ url: microData.screenshot.url, label: 'desktop' });
    }
    if (microData.image?.url && microData.image.url !== microData.screenshot?.url) {
      candidateUrls.push({ url: microData.image.url, label: 'og' });
    }
  }

  if (candidateUrls.length === 0) {
    source = 'fallback';
    const thumUrl = `https://image.thum.io/get/width/1280/crop/800/noanimate/${targetUrl}`;
    candidateUrls.push({ url: thumUrl, label: 'desktop' });
  }

  for (const og of siteMeta.ogImages) {
    if (candidateUrls.length >= 2) break;
    if (!candidateUrls.some((c) => c.url === og)) {
      candidateUrls.push({ url: og, label: 'preview' });
    }
  }

  const finalTitle = pageTitle || siteMeta.title || slug;
  const finalShortDesc =
    pageDescription ||
    siteMeta.description ||
    siteMeta.paragraphs[0] ||
    `Enterprise web & software platform engineered for ${finalTitle}.`;
  const finalCaseStudy = buildCaseStudy(slug, finalTitle, finalShortDesc, siteMeta);

  const downloaded = await Promise.all(
    candidateUrls.map((item, i) => downloadAndSaveImage(item.url, slug, `${item.label}-${i + 1}`)),
  );
  const savedImages = Array.from(new Set(downloaded.filter((u): u is string => Boolean(u))));

  if (savedImages.length === 0) {
    throw new Error(
      'Could not capture a screenshot from this URL. The target site may block automated previews or be unreachable. Please paste an image URL or upload a file manually.',
    );
  }

  return {
    success: true,
    url: targetUrl,
    coverImage: savedImages[0],
    galleryImages: savedImages,
    title: finalTitle,
    description: finalShortDesc,
    shortDesc: finalShortDesc,
    caseStudy: finalCaseStudy,
    techStack: siteMeta.techStack,
    source,
  };
}

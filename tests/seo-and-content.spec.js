// @ts-check
import { test, expect } from '@playwright/test';

const BASE_ORIGIN = 'https://codesnstack.com';

const INDEXABLE_ROUTES = [
  { path: '/', canonical: `${BASE_ORIGIN}/`, label: 'Homepage' },
  { path: '/case-studies', canonical: `${BASE_ORIGIN}/case-studies`, label: 'Case Studies' },
  { path: '/services/custom-web-erp', canonical: `${BASE_ORIGIN}/services/custom-web-erp`, label: 'Custom Web ERP' },
  { path: '/services/odoo-enterprise', canonical: `${BASE_ORIGIN}/services/odoo-enterprise`, label: 'Odoo Enterprise' },
  { path: '/services/custom-web-apps', canonical: `${BASE_ORIGIN}/services/custom-web-apps`, label: 'Custom Web Apps' },
  { path: '/services/mobile-apps', canonical: `${BASE_ORIGIN}/services/mobile-apps`, label: 'Mobile Apps' },
  { path: '/services/ai-integrations', canonical: `${BASE_ORIGIN}/services/ai-integrations`, label: 'AI Integrations' },
  { path: '/services/cloud-devops', canonical: `${BASE_ORIGIN}/services/cloud-devops`, label: 'Cloud & DevOps' },
  { path: '/services/erp-modernization', canonical: `${BASE_ORIGIN}/services/erp-modernization`, label: 'ERP Modernization' },
  { path: '/services/shopify-wordpress-ecommerce', canonical: `${BASE_ORIGIN}/services/shopify-wordpress-ecommerce`, label: 'Shopify & WordPress' },
  { path: '/services/ui-ux-design', canonical: `${BASE_ORIGIN}/services/ui-ux-design`, label: 'UI/UX Design' },
  { path: '/services/seo-performance', canonical: `${BASE_ORIGIN}/services/seo-performance`, label: 'Technical SEO' },
  { path: '/services/qa-security-audits', canonical: `${BASE_ORIGIN}/services/qa-security-audits`, label: 'QA & Security Audits' },
  { path: '/privacy-policy', canonical: `${BASE_ORIGIN}/privacy-policy`, label: 'Privacy Policy' },
  { path: '/terms-and-conditions', canonical: `${BASE_ORIGIN}/terms-and-conditions`, label: 'Terms & Conditions' },
];

const FORBIDDEN_PUBLIC_COPY = [
  /\bneon\s*db\b/i,
  /\bai[- ]generated\b/i,
  /\b12\s*hours?\b/i,
  /\b12h\s*workflow/i,
  /\bfrom database\b/i,
  /\bin the database\b/i,
  /\blorem ipsum\b/i,
  /\b99\.99%\s*sla\b/i,
  /\bundefined\b/,
  /\bNaN\b/,
];

const MOCK_BROCHURES = [
  {
    id: 'test-mobile',
    iconKey: 'smartphone',
    accent: 'from-blue-600/15 via-indigo-500/10 to-cyan-500/15 border-blue-400/30',
    badge: { en: 'Mobile Apps', ar: 'تطبيقات الجوال' },
    title: { en: 'Android (Kotlin), iOS (Swift) & Flutter Mobile Apps', ar: 'تطبيقات Android و iOS و Flutter' },
    subtitle: { en: 'Native Kotlin, Swift & Flutter apps built for speed and retention.', ar: 'تطبيقات أصيلة وسريعة.' },
    points: {
      en: ['Android (Kotlin), iOS (Swift) & Flutter', 'Offline sync & push alerts', 'App Store & Play Store launches'],
      ar: ['تطوير Android و iOS و Flutter', 'مزامنة دون اتصال', 'رفع على المتاجر'],
    },
    category: 'mobile-apps',
    displayOrder: 1,
  },
  {
    id: 'test-ai',
    iconKey: 'bot',
    accent: 'from-emerald-500/15 via-teal-500/10 to-cyan-500/15 border-emerald-400/30',
    badge: { en: 'AI Automation', ar: 'الأتمتة الذكية' },
    title: { en: 'AI Chatbots, LLM Agents & n8n Workflow Automation', ar: 'مساعدي AI وأتمتة n8n' },
    subtitle: { en: '24/7 AI assistants & n8n workflows that qualify leads.', ar: 'مساعدون أذكياء وأتمتة.' },
    points: {
      en: ['Custom AI chatbots & RAG search', 'n8n CRM & WhatsApp sync', 'Safe guardrails & human handoff'],
      ar: ['روبوتات ذكية وبحث RAG', 'أتمتة CRM و WhatsApp', 'ضوابط أمان'],
    },
    category: 'ai-automation',
    displayOrder: 2,
  },
  {
    id: 'test-ecom',
    iconKey: 'globe',
    accent: 'from-violet-500/15 via-purple-500/10 to-indigo-500/15 border-violet-400/30',
    badge: { en: 'E-Commerce', ar: 'التجارة الإلكترونية' },
    title: { en: 'WordPress, Shopify & WooCommerce Growth Acceleration', ar: 'تطوير WordPress و Shopify' },
    subtitle: { en: 'High-converting stores tuned for SEO and speed.', ar: 'متاجر عالية التحويل.' },
    points: {
      en: ['Custom Shopify & WordPress themes', 'Stripe & PayPal checkout tuning', 'Technical SEO & Core Web Vitals'],
      ar: ['تصاميم مخصصة وسريعة', 'تحسين الدفع', 'SEO تقني'],
    },
    category: 'ecommerce-cms',
    displayOrder: 3,
  },
  {
    id: 'test-cloud',
    iconKey: 'shield',
    accent: 'from-amber-500/15 via-orange-500/10 to-rose-500/15 border-amber-400/30',
    badge: { en: 'Cloud & DevOps', ar: 'السحابة والأمان' },
    title: { en: 'Cloud Architecture, DevOps, CI/CD & Server Security', ar: 'البنية السحابية والأمان' },
    subtitle: { en: 'Resilient cloud infrastructure & zero-trust security.', ar: 'بنية سحابية مستقرة.' },
    points: {
      en: ['AWS, Azure & Vercel deployments', 'Automated CI/CD & backups', 'OWASP audits & RBAC security'],
      ar: ['استضافة سحابية مستقرة', 'خطوط نشر CI/CD', 'تدقيق OWASP'],
    },
    category: 'cloud-devops',
    displayOrder: 4,
  },
];

async function mockSiteApis(page) {
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
  await page.route('https://fonts.gstatic.com/**', (route) => route.abort());
  await page.route('**/_vercel/insights/**', (route) => route.abort());
  await page.route('**/api/**', async (route) => {
    const url = route.request().url();
    if (url.includes('/api/b2b/brochures')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BROCHURES) });
    }
    if (url.includes('/api/b2b/story-slides')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    }
    if (url.includes('/api/chat')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ provider: 'mock', sessions: [] }),
      });
    }
    if (url.includes('/api/auth/me')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ authenticated: false }) });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });
}

test.describe('SEO, Google Indexability & Full-Site Content Hygiene', () => {
  test('every public sitemap URL is indexable with unique title, description, canonical, and valid H1', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    await mockSiteApis(page);

    const seenTitles = new Set();
    const seenDescriptions = new Set();

    for (const route of INDEXABLE_ROUTES) {
      await page.goto(route.path, { waitUntil: 'domcontentloaded' });

      // Wait for SPA route SEO sync and lazy route chunk to render its H1
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', route.canonical);
      await expect(page.locator('h1').first()).toBeVisible();

      const title = (await page.title()).trim();
      const description = ((await page.locator('meta[name="description"]').getAttribute('content')) || '').trim();
      const keywords = ((await page.locator('meta[name="keywords"]').getAttribute('content')) || '').trim();
      const robots = ((await page.locator('meta[name="robots"]').getAttribute('content')) || '').trim();
      const ogUrl = ((await page.locator('meta[property="og:url"]').getAttribute('content')) || '').trim();
      const ogTitle = ((await page.locator('meta[property="og:title"]').getAttribute('content')) || '').trim();

      expect.soft(title.length, `${route.path} title should be meaningful`).toBeGreaterThanOrEqual(20);
      expect.soft(description.length, `${route.path} description should be meaningful`).toBeGreaterThanOrEqual(50);
      expect.soft(keywords.length, `${route.path} meta keywords should be present`).toBeGreaterThanOrEqual(20);
      expect.soft(robots, `${route.path} must allow Google indexing`).toMatch(/index\s*,\s*follow/i);
      expect.soft(robots, `${route.path} must not be noindex`).not.toMatch(/noindex/i);
      expect.soft(ogUrl, `${route.path} og:url must match canonical`).toBe(route.canonical);
      expect.soft(ogTitle.length, `${route.path} og:title must be present`).toBeGreaterThan(10);

      expect.soft(seenTitles.has(title), `Duplicate <title> on ${route.path}: "${title}"`).toBe(false);
      expect.soft(seenDescriptions.has(description), `Duplicate description on ${route.path}`).toBe(false);
      seenTitles.add(title);
      seenDescriptions.add(description);

      // Copy hygiene audit across visible text of every public page
      const bodyText = await page.evaluate(() => document.body.innerText);
      for (const pattern of FORBIDDEN_PUBLIC_COPY) {
        expect.soft(bodyText, `${route.path} leaked forbidden text matching ${pattern}`).not.toMatch(pattern);
      }
    }

    expect(pageErrors, `Runtime page errors detected: ${pageErrors.join(' | ')}`).toEqual([]);
  });

  test('homepage includes valid JSON-LD structured data, sitemap.xml, and robots.txt', async ({ page, request }) => {
    await mockSiteApis(page);
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const jsonLdRaw = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(jsonLdRaw).toBeTruthy();
    const parsed = JSON.parse(jsonLdRaw || '{}');
    const schemaTypes = Array.isArray(parsed['@type']) ? parsed['@type'] : [parsed['@type']];
    expect(schemaTypes).toContain('ProfessionalService');
    expect(schemaTypes).toContain('Organization');
    expect(parsed.url).toBe(BASE_ORIGIN);
    expect(Array.isArray(parsed.sameAs)).toBe(true);
    expect(parsed.sameAs.length).toBeGreaterThanOrEqual(3);

    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.ok()).toBe(true);
    const sitemapText = await sitemapRes.text();
    for (const route of INDEXABLE_ROUTES) {
      expect(sitemapText, `sitemap.xml missing ${route.canonical}`).toContain(`<loc>${route.canonical}</loc>`);
    }

    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.ok()).toBe(true);
    const robotsText = await robotsRes.text();
    expect(robotsText).toContain('Allow: /');
    expect(robotsText).toContain('Disallow: /admin');
    expect(robotsText).toContain(`Sitemap: ${BASE_ORIGIN}/sitemap.xml`);
  });

  test('/admin route is properly marked noindex, nofollow', async ({ page }) => {
    await mockSiteApis(page);
    await page.goto('/admin', { waitUntil: 'domcontentloaded' });
    const robots = page.locator('meta[name="robots"]');
    await expect(robots).toHaveAttribute('content', /noindex,\s*nofollow/i);
  });

  test('brochure flyers render distinct content, proper logo image, and isolated per-flyer print portal', async ({ page }) => {
    await mockSiteApis(page);
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: /Digital Consultation Brochure & Service Flyers/i })).toBeVisible();

    for (const brochure of MOCK_BROCHURES) {
      await expect(page.getByRole('heading', { name: brochure.title.en })).toBeVisible();
    }

    // Trigger Print Flyer for the 2nd flyer (AI Automation) while stubbing window.print()
    await page.evaluate(() => {
      window.__printCalled = 0;
      window.print = () => {
        window.__printCalled += 1;
      };
    });

    const aiCard = page.locator('#brochure article').filter({ hasText: 'AI Chatbots, LLM Agents' });
    await aiCard.getByRole('button', { name: /Print Flyer/i }).click();

    await expect.poll(() => page.evaluate(() => window.__printCalled)).toBe(1);
    const portal = page.locator('#brochure-print-portal .flyer-print-page');
    await expect(portal).toHaveCount(1);
    await expect(portal).toContainText('AI Chatbots, LLM Agents & n8n Workflow Automation');
    await expect(portal).toContainText('https://codesnstack.com');
    await expect(portal.locator('img[src="/logo.svg"]')).toHaveCount(1);
  });

  test('footer social links and contact links are present with valid external targets', async ({ page }) => {
    await mockSiteApis(page);
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const footer = page.locator('footer');
    await expect(footer.getByRole('link', { name: /Facebook/i })).toHaveAttribute('href', /facebook\.com\/CodesNStack/i);
    await expect(footer.getByRole('link', { name: /Instagram/i })).toHaveAttribute('href', /instagram\.com\/codesnstack\.ai/i);
    await expect(footer.getByRole('link', { name: /LinkedIn/i })).toHaveAttribute('href', /linkedin\.com\/company\/codesnstack/i);
    await expect(footer.getByRole('link', { name: /WhatsApp/i })).toHaveAttribute('href', /wa\.me\/96874198879/i);
  });
});

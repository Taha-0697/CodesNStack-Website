// @ts-check
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const sitemap = fs.readFileSync(path.resolve('public/sitemap.xml'), 'utf8');
const sitemapPaths = Array.from(sitemap.matchAll(/<loc>\s*https:\/\/codesnstack\.com(.*?)\s*<\/loc>/g), (match) => match[1] || '/');

async function mockApiRoutes(page, { authenticated = false } = {}) {
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
  await page.route('https://fonts.gstatic.com/**', (route) => route.abort());
  await page.route('**/_vercel/insights/**', (route) => route.abort());
  await page.route('**/api/**', async (route) => {
    const url = route.request().url();
    if (url.includes('/api/chat')) {
      const method = route.request().method();
      if (method === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            provider: 'gemini',
            sessions: [],
          }),
        });
      }
      if (method === 'PUT') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, provider: 'gemini' }),
        });
      }
      const body = route.request().postDataJSON?.() || {};
      if (body.action === 'register_lead') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, inquiryId: 'inq-live-1' }),
        });
      }
      const msg = String(body.message || '').toLowerCase();
      if (msg.includes('human')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            handoffToHuman: true,
            provider: 'handoff',
            reply: 'Transferring you to a real human agent now.',
          }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          handoffToHuman: false,
          provider: 'gemini',
          reply: `AI Agent answer for: ${body.message}. We build Shopify, WordPress, and Odoo platforms tailored to your requirements.`,
        }),
      });
    }
    if (url.includes('/api/b2b/story-slides')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'website',
            iconKey: 'globe',
            accent: 'from-cyan-500/25 via-blue-500/15 to-indigo-500/25 border-cyan-400/35',
            badge: { en: '01 • Website Journey', ar: '٠١ • رحلة بناء الموقع' },
            title: { en: 'How Your Website Is Created & Why It Grows Sales', ar: 'كيف يُبنى موقعك الإلكتروني' },
            summary: { en: 'Custom Code, WordPress, Shopify & Odoo.', ar: 'برمجة مخصصة ومنصات Low-Code.' },
            steps: [{ step: '1', label: { en: 'Strategy', ar: 'التخطيط' }, detail: { en: 'Goals & UX', ar: 'الأهداف' } }],
            impact: { en: 'Turns visitors into leads.', ar: 'يحوّل الزوار إلى عملاء.' },
          },
          {
            id: 'app',
            iconKey: 'smartphone',
            accent: 'from-emerald-500/25 via-teal-500/15 to-cyan-500/25 border-emerald-400/35',
            badge: { en: '02 • Mobile App Journey', ar: '٠٢ • رحلة تطبيق الجوال' },
            title: { en: 'How Your Android & iOS App Is Built for Users', ar: 'كيف يُصمّم تطبيق Android و iOS' },
            summary: { en: 'Native Kotlin, Swift & Flutter apps.', ar: 'تطبيقات أصيلة ومتعددة المنصات.' },
            steps: [{ step: '1', label: { en: 'Wireframe', ar: 'النماذج' }, detail: { en: 'User flows', ar: 'المسارات' } }],
            impact: { en: 'Boosts repeat bookings.', ar: 'يرفع ولاء العملاء.' },
          },
          {
            id: 'app-follow-up',
            iconKey: 'smartphone',
            accent: 'from-emerald-500/25 via-teal-500/15 to-cyan-500/25 border-emerald-400/35',
            badge: { en: '03 • Mobile App Journey', ar: '٠٣ • رحلة تطبيق الجوال' },
            title: { en: 'How Your App Reaches More Users', ar: 'كيف يصل تطبيقك إلى مزيد من المستخدمين' },
            summary: { en: 'A second chapter for mobile apps.', ar: 'فصل ثانٍ لتطبيقات الجوال.' },
            steps: [{ step: '1', label: { en: 'Launch', ar: 'الإطلاق' }, detail: { en: 'Reach users', ar: 'الوصول للمستخدمين' } }],
            impact: { en: 'Expands your audience.', ar: 'يوسّع جمهورك.' },
          },
        ]),
      });
    }
    if (url.includes('/api/health')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'ok', service: 'CodesNStack API' }),
      });
    }
    if (url.includes('/api/auth/me')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          authenticated
            ? {
                authenticated: true,
                user: {
                  id: 'u-admin-1',
                  name: 'Taha Admin',
                  email: 'admin@codesnstack.com',
                  roles: ['super_admin', 'admin', 'project_manager', 'marketing_manager', 'review_manager'],
                },
              }
            : { authenticated: false }
        ),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });
}

test.describe('CodesNStack Full App E2E', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
  });

  test('loads homepage with global market copy, contact phone, and zero page errors', async ({ page }) => {
    const consoleErrors = [];
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');

    await expect(page).toHaveTitle(/CodesNStack/i);
    await expect(page.locator('#estimator')).toHaveCount(0);
    await expect(page.locator('#contact')).toBeVisible();
    await expect(page.getByText(/USA, UK, Germany, UAE, Oman/i).first()).toBeVisible();
    await expect(page.getByText(/How Your Website Is Created/i)).toBeVisible();
    const mobileJourneyTag = page.getByRole('button', { name: 'Mobile App Journey', exact: true });
    await expect(mobileJourneyTag).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'How Your App Reaches More Users' })).toHaveCount(1);
    await mobileJourneyTag.click();
    await expect(page.getByText(/How Your Android & iOS App Is Built/i)).toBeVisible();
    await page.getByRole('button', { name: 'How Your App Reaches More Users' }).click();
    await expect(mobileJourneyTag).toHaveClass(/bg-indigo-600/);

    const phoneLink = page.locator('a[href="tel:+96874198879"]');
    await expect(phoneLink).toBeVisible();
    await expect(phoneLink).toContainText('+968 7419 8879');

    expect(consoleErrors).toEqual([]);
  });

  test('serves route-specific SEO metadata for every public sitemap page', async ({ page }) => {
    for (const routePath of sitemapPaths) {
      await page.goto(routePath);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `https://codesnstack.com${routePath}`
      );
      if (routePath !== '/') {
        await expect(page).not.toHaveTitle(/CodesNStack \| Global Digital Engineering/);
      }
    }
  });

  test('toggles language direction between LTR (en) and RTL (ar)', async ({ page }) => {
    await page.goto('/');

    const html = page.locator('html');
    await expect(html).toHaveAttribute('dir', 'ltr');

    await page.getByRole('button', { name: 'العربية', exact: true }).first().click();
    await expect(html).toHaveAttribute('dir', 'rtl');
    await expect(html).toHaveAttribute('lang', 'ar');

    await page.getByRole('button', { name: 'EN', exact: true }).first().click();
    await expect(html).toHaveAttribute('dir', 'ltr');
    await expect(html).toHaveAttribute('lang', 'en');
  });

  test('toggles dark/light theme on html root', async ({ page }) => {
    await page.goto('/');

    const html = page.locator('html');
    const wasDark = await html.evaluate((el) => el.classList.contains('dark'));

    const themeButton = page.getByRole('button', { name: /theme|dark|light|mode/i }).first();
    await themeButton.click();

    await expect
      .poll(() => html.evaluate((el) => el.classList.contains('dark')))
      .toBe(!wasDark);
  });

  test('renders all service and case studies routes cleanly', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const routes = [
      '/case-studies',
      '/services/custom-web-erp',
      '/services/odoo-enterprise',
      '/services/custom-web-apps',
      '/services/mobile-apps',
      '/services/ai-integrations',
      '/services/cloud-devops',
      '/services/erp-modernization',
    ];

    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator('main')).toBeVisible();
      await expect(page.getByRole('heading').first()).toBeVisible();
    }

    expect(pageErrors).toEqual([]);
  });

  test('Chat with Us widget answers via AI bot, links WhatsApp, and redirects to human agent', async ({ page }) => {
    await page.goto('/');

    // WhatsApp floating link is visible
    const waLink = page.locator('a[href^="https://wa.me/96874198879"]').first();
    await expect(waLink).toBeVisible();

    // Chat with Us opens by default on load and greets the visitor
    const dialog = page.getByRole('dialog', { name: /CodesNStack Live Chat/i });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/How can we help you today\?/i)).toBeVisible();

    // Ask a question first -> triggers Name/Email/Phone form
    const starterInput = dialog.getByRole('textbox', { name: /Chat message/i });
    await starterInput.fill('Do you build Shopify and WordPress websites?');
    await dialog.getByRole('button', { name: /Send message/i }).click();

    await expect(dialog.getByText(/Quick Details to Answer Your Question/i)).toBeVisible();
    await dialog.getByRole('textbox', { name: /Chat Visitor Name/i }).fill('Zaid Al-Lawati');
    await dialog.getByRole('textbox', { name: /Chat Visitor Phone/i }).fill('91234567');
    await dialog.getByRole('textbox', { name: /Chat Visitor Email/i }).fill('zaid@omanenterprise.om');
    await dialog.getByRole('button', { name: /Start Live Chat/i }).click();

    // Pending question is automatically answered after registration
    await expect(dialog.getByText(/AI Agent answer for: Do you build Shopify and WordPress websites\?/i)).toBeVisible();

    // Request real human agent handoff
    const input = dialog.getByRole('textbox', { name: /Chat message/i });
    await input.fill('I want to speak with a real human agent');
    await dialog.getByRole('button', { name: /Send message/i }).click();

    await expect(dialog.getByText(/customer care team is a little busy/i)).toBeVisible();
    await expect(dialog.getByText(/Waiting for Human Agent/i)).toBeVisible();
  });

  test('Admin Portal renders login and authenticated Live Chat & Automation dashboards', async ({ page }) => {
    await page.goto('/admin');
    await expect(page.locator('input[type="password"]').first()).toBeVisible();

    // Authenticate into AdminPortal via mocked session
    await mockApiRoutes(page, { authenticated: true });
    await page.evaluate(() => {
      sessionStorage.setItem(
        'codesnstack_active_user',
        JSON.stringify({
          id: 'u-admin-1',
          name: 'Taha Admin',
          email: 'admin@codesnstack.com',
          roles: ['super_admin', 'admin', 'project_manager', 'marketing_manager', 'review_manager'],
        })
      );
    });
    await page.reload();

    // Create a live visitor session in localStorage so Live Chat shows a real session (no seeded dummy chats)
    await page.evaluate(() => {
      localStorage.setItem(
        'codesnstack_chat_sessions_v1',
        JSON.stringify([
          {
            id: 'chat-live-test',
            visitorName: 'Zaid Al-Lawati',
            visitorPhone: '+96891234567',
            visitorEmail: 'zaid@omanenterprise.om',
            status: 'human_requested',
            channel: 'web',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            messages: [
              {
                id: 'm1',
                sender: 'visitor',
                senderName: 'Zaid Al-Lawati',
                text: 'Need Custom ERP pricing',
                timestamp: new Date().toISOString(),
              },
            ],
          },
        ])
      );
      window.dispatchEvent(new CustomEvent('codesnstack_chat_updated'));
    });

    // Open Live Chat tab, check Train AI Bot, Chatwoot, WhatsApp/Email Lead buttons, and send a human agent reply
    await page.getByRole('button', { name: /Live Chat/i }).click();
    await expect(page.getByText(/Live Chat Console — AI Bots & Human Agents/i)).toBeVisible();
    await expect(page.getByText(/LLM: gemini/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /WhatsApp Lead/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Send via Hostinger/i })).toBeVisible();

    await page.getByRole('button', { name: /Train AI Bot/i }).click();
    await expect(page.getByRole('textbox', { name: /AI Bot Training Prompt/i })).toBeVisible();
    await expect(page.getByText(/Self-Learned Q&A Memory/i)).toBeVisible();
    await page.getByRole('button', { name: /Save Training/i }).click();
    await expect(page.getByRole('button', { name: /Saved!/i })).toBeVisible();

    await page.getByRole('button', { name: /Chatwoot Dashboard/i }).click();
    await expect(page.getByRole('textbox', { name: /Chatwoot Website Token/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Facebook \/CodesNStack/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Instagram @codesnstack\.ai/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /LinkedIn \/company\/codesnstack/i })).toBeVisible();

    const replyInput = page.getByRole('textbox', { name: /Human agent reply/i });
    await replyInput.fill('Hello Daniel, our senior ERP architect is joining now.');
    await page.getByRole('button', { name: /Send Reply/i }).click();
    await expect(page.getByText('Hello Daniel, our senior ERP architect is joining now.').last()).toBeVisible();

    // Open Automation tab
    await page.getByRole('button', { name: /Automation/i }).click();
    await expect(page.getByText(/Automation Center — Marketing, Email, Leads & SEO/i)).toBeVisible();

    // Verify all remaining Command Center dashboard windows & views open cleanly without errors
    const tabChecks = [
      { btn: /^Projects/i, heading: /Projects|Add New Project/i },
      { btn: /^Case Studies/i, heading: /Case Studies|Enterprise CMS/i },
      { btn: /^Logo Marquee/i, heading: /Logo Marquee|Client Logos/i },
      { btn: /^Marketing & Ads/i, heading: /Marketing|Campaigns|Google Analytics/i },
      { btn: /^Hero Reels/i, heading: /Hero|Story Slides|Reel/i },
      { btn: /^Reviews/i, heading: /Reviews|Sync Live Google Reviews/i },
      { btn: /^Inquiries & Leads/i, heading: /Inquiries|Leads/i },
      { btn: /^Team & Roles/i, heading: /Dynamic Custom Roles|Management Team/i },
      { btn: /^System Settings/i, heading: /Environment-Managed Configuration|Google Business Profile/i },
    ];
    for (const tab of tabChecks) {
      await page.getByRole('button', { name: tab.btn }).first().click();
      await expect(page.locator('body')).toContainText(tab.heading);
    }
  });
});

// @ts-check
import { test, expect } from '@playwright/test';

async function mockApiRoutes(page) {
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
  await page.route('https://fonts.gstatic.com/**', (route) => route.abort());
  await page.route('**/_vercel/insights/**', (route) => route.abort());
  await page.route('**/api/**', async (route) => {
    const url = route.request().url();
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
        body: JSON.stringify({ authenticated: false }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });
}

test.describe('CodesNStack Website E2E', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiRoutes(page);
  });

  test('loads homepage with CodesNStack branding and contact phone', async ({ page }) => {
    const consoleErrors = [];
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');

    await expect(page).toHaveTitle(/CodesNStack/i);
    await expect(page.locator('#estimator')).toHaveCount(0);
    await expect(page.locator('#contact')).toBeVisible();

    const phoneLink = page.locator('a[href="tel:+96874198879"]');
    await expect(phoneLink).toBeVisible();
    await expect(phoneLink).toContainText('+968 7419 8879');

    expect(consoleErrors).toEqual([]);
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

  test('renders lazy-loaded service and case studies routes', async ({ page }) => {
    await page.goto('/services/custom-web-erp');
    await expect(page.locator('main')).toBeVisible();
    await expect(page.getByRole('heading').first()).toBeVisible();

    await page.goto('/case-studies');
    await expect(page.locator('main')).toBeVisible();
    await expect(page.getByRole('heading').first()).toBeVisible();
  });

  test('renders admin portal login view', async ({ page }) => {
    await page.goto('/admin');
    await expect(page.locator('input[type="password"]').first()).toBeVisible();
  });
});

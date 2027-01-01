import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const outputPath = path.join(process.cwd(), 'docs', 'search-console-report.json');
const property = (process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL || '').trim();
const rawCredentials = (process.env.GOOGLE_SEARCH_CONSOLE_SERVICE_ACCOUNT_JSON || '').trim();

function dayOffset(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

function base64Url(value) {
  return Buffer.from(value).toString('base64url');
}

function saveReport(report) {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(report, null, 2), 'utf8');
  const indexingPath = path.join(path.dirname(outputPath), 'seo-indexing-status.json');
  if (fs.existsSync(indexingPath)) {
    try {
      const indexing = JSON.parse(fs.readFileSync(indexingPath, 'utf8'));
      fs.writeFileSync(indexingPath, JSON.stringify({ ...indexing, searchConsole: report }, null, 2), 'utf8');
    } catch {
      console.warn('[gsc-report] Could not append Search Console status to the sitemap report.');
    }
  }
}

async function getAccessToken(credentials) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = base64Url(JSON.stringify({
    iss: credentials.client_email,
    scope: 'https://www.googleapis.com/auth/webmasters.readonly',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  }));
  const unsigned = `${header}.${claims}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsigned);
  const assertion = `${unsigned}.${signer.sign(credentials.private_key).toString('base64url')}`;
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!response.ok) throw new Error(`OAuth token endpoint returned HTTP ${response.status}`);
  const data = await response.json();
  if (!data.access_token) throw new Error('OAuth token response did not include an access token.');
  return data.access_token;
}

async function querySearchConsole(accessToken, startDate, endDate, dimensions = [], country = '', pageContains = '') {
  const body = { startDate, endDate, dimensions, rowLimit: 25 };
  const filters = [];
  if (country) filters.push({ dimension: 'country', operator: 'equals', expression: country });
  if (pageContains) filters.push({ dimension: 'page', operator: 'contains', expression: pageContains });
  if (filters.length) body.dimensionFilterGroups = [{ filters }];
  const response = await fetch(
    `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(property)}/searchAnalytics/query`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    },
  );
  if (!response.ok) throw new Error(`Search Console API returned HTTP ${response.status}`);
  const data = await response.json();
  return Array.isArray(data.rows) ? data.rows : [];
}

const baseReport = {
  checkedAt: new Date().toISOString(),
  property: property || null,
  dateRange: { startDate: dayOffset(31), endDate: dayOffset(4) },
};

if (!property || !rawCredentials) {
  const report = {
    ...baseReport,
    status: 'not_configured',
    message: 'Configure GOOGLE_SEARCH_CONSOLE_SITE_URL and GOOGLE_SEARCH_CONSOLE_SERVICE_ACCOUNT_JSON; grant the service account read access to that Search Console property and enable the Search Console API.',
    global: null,
    oman: null,
    queries: [],
    pages: [],
  };
  saveReport(report);
  console.warn(`[gsc-report] ${report.message}`);
} else {
  try {
    const credentials = JSON.parse(rawCredentials);
    if (!credentials.client_email || !credentials.private_key) {
      throw new Error('Service account JSON is missing client_email or private_key.');
    }
    const accessToken = await getAccessToken(credentials);
    const { startDate, endDate } = baseReport.dateRange;
    const [globalRows, omanRows, queries, pages, blogPages] = await Promise.all([
      querySearchConsole(accessToken, startDate, endDate),
      querySearchConsole(accessToken, startDate, endDate, [], 'OMN'),
      querySearchConsole(accessToken, startDate, endDate, ['query']),
      querySearchConsole(accessToken, startDate, endDate, ['page']),
      querySearchConsole(accessToken, startDate, endDate, ['page'], '', 'https://codesnstack.com/blog/'),
    ]);
    const totals = (rows) => rows[0]
      ? {
          clicks: rows[0].clicks,
          impressions: rows[0].impressions,
          ctr: rows[0].ctr,
          averagePosition: rows[0].position,
        }
      : { clicks: 0, impressions: 0, ctr: 0, averagePosition: null };
    saveReport({
      ...baseReport,
      status: 'configured',
      message: 'Search Console data retrieved successfully.',
      global: totals(globalRows),
      oman: totals(omanRows),
      queries: queries.map((row) => ({ query: row.keys?.[0] || '', ...totals([row]) })),
      pages: pages.map((row) => ({ page: row.keys?.[0] || '', ...totals([row]) })),
      articles: blogPages.map((row) => ({ page: row.keys?.[0] || '', ...totals([row]) })),
    });
    console.log('[gsc-report] Search Console report written for global, Oman, query, and page metrics.');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Search Console report failed.';
    saveReport({
      ...baseReport,
      status: 'error',
      message,
      global: null,
      oman: null,
      queries: [],
      pages: [],
    });
    console.error(`[gsc-report] ${message}`);
  }
}

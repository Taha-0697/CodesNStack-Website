import { createSign } from "node:crypto";
import {
  SESSION_COOKIE_NAME,
  parseCookies,
  verifySessionToken,
} from "./_lib/authUtils.js";
import prisma from "./_lib/prisma.js";
import { sendJson, setCorsHeaders } from "./_lib/http.js";

const gscSetup =
  "Set GOOGLE_SEARCH_CONSOLE_SITE_URL and GOOGLE_SEARCH_CONSOLE_SERVICE_ACCOUNT_JSON; enable the Search Console API and grant the service account read access to that property.";
const metaSetup =
  "Configure the Page/Instagram account IDs and server-side Meta access token with pages_read_engagement, read_insights, instagram_basic, and instagram_manage_insights permissions.";

type ServiceAccountCredentials = { client_email: string; private_key: string };
type SearchRow = {
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  keys?: string[];
};

type WorkflowRun = {
  id: number;
  name?: string;
  path?: string;
  branch?: string;
  status?: string;
  conclusion?: string | null;
  html_url?: string;
  run_number?: number;
  created_at?: string;
};

function isAuthorized(req: any) {
  const cookies = parseCookies(req.headers?.cookie);
  const session = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
  return Boolean(
    session &&
      Array.isArray(session.roles) &&
      session.roles.some((role: string) =>
        ["super_admin", "admin", "marketing_manager"].includes(role),
      ),
  );
}

function encode(value: object) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

async function getGoogleToken(credentials: ServiceAccountCredentials) {
  const now = Math.floor(Date.now() / 1000);
  const head = encode({ alg: "RS256", typ: "JWT" });
  const claim = encode({
    iss: credentials.client_email,
    scope: "https://www.googleapis.com/auth/webmasters.readonly",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  });
  const unsigned = `${head}.${claim}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  const assertion = `${unsigned}.${signer.sign(credentials.private_key).toString("base64url")}`;
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!response.ok) throw new Error(`OAuth endpoint HTTP ${response.status}`);
  const result = await response.json();
  if (!result.access_token) throw new Error("OAuth response has no access token.");
  return result.access_token as string;
}

function dateOffset(days: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

async function searchConsole() {
  const site = (process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL || "").trim();
  const raw = (process.env.GOOGLE_SEARCH_CONSOLE_SERVICE_ACCOUNT_JSON || "").trim();
  if (!site || !raw) return { status: "not_configured", message: gscSetup };
  try {
    const credentials = JSON.parse(raw) as Partial<ServiceAccountCredentials>;
    if (!credentials.client_email || !credentials.private_key) {
      throw new Error("Service account JSON needs client_email and private_key.");
    }
    const token = await getGoogleToken({
      client_email: credentials.client_email,
      private_key: credentials.private_key,
    });
    const startDate = dateOffset(31);
    const endDate = dateOffset(4);
    const query = async (dimensions: string[] = [], country = "", pageContains = "") => {
      const body: {
        startDate: string;
        endDate: string;
        dimensions: string[];
        rowLimit: number;
        dimensionFilterGroups?: Array<{ filters: Array<{ dimension: string; operator: string; expression: string }> }>;
      } = { startDate, endDate, dimensions, rowLimit: 31 };
      const filters = [];
      if (country) filters.push({ dimension: "country", operator: "equals", expression: country });
      if (pageContains) filters.push({ dimension: "page", operator: "contains", expression: pageContains });
      if (filters.length) body.dimensionFilterGroups = [{ filters }];
      const response = await fetch(
        `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      if (!response.ok) throw new Error(`Search Console API HTTP ${response.status}`);
      const result = await response.json() as { rows?: SearchRow[] };
      return Array.isArray(result.rows) ? result.rows : [];
    };
    const [global, oman, queries, pages, trendRows, blogPages] = await Promise.all([
      query(),
      query([], "OMN"),
      query(["query"]),
      query(["page"]),
      query(["date"]),
      query(["page"], "", "https://codesnstack.com/blog/"),
    ]);
    const metrics = (rows: SearchRow[]) => rows[0]
      ? { clicks: rows[0].clicks, impressions: rows[0].impressions, ctr: rows[0].ctr, averagePosition: rows[0].position }
      : { clicks: 0, impressions: 0, ctr: 0, averagePosition: null };
    return {
      status: "configured",
      dateRange: { startDate, endDate },
      global: metrics(global),
      oman: metrics(oman),
      queries: queries.map((row) => ({ query: row.keys?.[0] || "", ...metrics([row]) })),
      pages: pages.map((row) => ({ page: row.keys?.[0] || "", ...metrics([row]) })),
      articles: blogPages.map((row) => ({ page: row.keys?.[0] || "", ...metrics([row]) })),
      trend: trendRows.map((row) => ({
        date: row.keys?.[0] || "",
        ...metrics([row]),
      })),
    };
  } catch (error) {
    return { status: "error", message: error instanceof Error ? error.message : "Search Console request failed." };
  }
}

async function githubWorkflowRuns() {
  const repo = (process.env.GITHUB_REPOSITORY || "Taha-0697/CodesNStack-Website").trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) {
    return { status: "not_configured", message: "Configure GITHUB_REPOSITORY as owner/repository." };
  }
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "CodesNStack-Analytics",
  };
  const token = (process.env.GITHUB_ACTIONS_TOKEN || "").trim();
  if (token) headers.Authorization = `Bearer ${token}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(
      `https://api.github.com/repos/${repo}/actions/runs?per_page=10`,
      { headers, signal: controller.signal },
    );
    if (!response.ok) {
      return {
        status: "error",
        message: `GitHub Actions API HTTP ${response.status}; configure a read-only GITHUB_ACTIONS_TOKEN if the repository is private or rate-limited.`,
      };
    }
    const result = await response.json() as { workflow_runs?: WorkflowRun[] };
    return {
      status: "configured",
      data: (result.workflow_runs || []).map((run) => ({
        id: run.id,
        name: run.name || run.path || "Workflow",
        branch: run.branch || "",
        status: run.status || "unknown",
        conclusion: run.conclusion || null,
        url: run.html_url || "",
        runNumber: run.run_number || 0,
        createdAt: run.created_at || "",
      })),
    };
  } catch {
    return {
      status: "error",
      message: "GitHub Actions status could not be loaded; check network access and repository permissions.",
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function metaInsights(accountId: string, token: string, fields: string[]) {
  if (!accountId || !token) return { status: "not_configured", message: metaSetup };
  try {
    const url = new URL(`https://graph.facebook.com/${process.env.META_GRAPH_VERSION || "v27.0"}/${encodeURIComponent(accountId)}/insights`);
    url.searchParams.set("metric", fields.join(","));
    url.searchParams.set("period", "day");
    url.searchParams.set("access_token", token);
    const response = await fetch(url);
    if (!response.ok) return { status: "error", message: `Meta Insights API HTTP ${response.status}; verify account access, token validity, and read scopes.` };
    const result = await response.json() as { data?: Array<{ name?: string; values?: Array<{ value?: number | string }> }> };
    return { status: "configured", data: Array.isArray(result.data) ? result.data : [] };
  } catch {
    return { status: "error", message: "Meta Insights request failed; check server network and configured account permissions." };
  }
}

async function linkedinAnalytics() {
  const token = (process.env.LINKEDIN_ANALYTICS_ACCESS_TOKEN || "").trim();
  const org = (process.env.LINKEDIN_ORG_URN || "").trim();
  const confirmed = process.env.LINKEDIN_ANALYTICS_TOKEN_VALID === "true";
  if (!confirmed || !token || !org) {
    return {
      status: "not_configured",
      message: "Read-only LinkedIn analytics is disabled until a valid token is manually repaired and explicitly configured with r_organization_social. No LinkedIn request was made.",
    };
  }
  try {
    const orgUrn = /^\d+$/.test(org) ? `urn:li:organization:${org}` : org;
    const url = new URL("https://api.linkedin.com/rest/organizationalEntityShareStatistics");
    url.searchParams.set("q", "organizationalEntity");
    url.searchParams.set("organizationalEntity", orgUrn);
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        "LinkedIn-Version": process.env.LINKEDIN_API_VERSION || "202611",
        "X-Restli-Protocol-Version": "2.0.0",
      },
    });
    if (!response.ok) return { status: "error", message: `LinkedIn read-only analytics HTTP ${response.status}; no posts were attempted.` };
    const result = await response.json() as {
      elements?: Array<{ totalShareStatistics?: Record<string, number | string> }>;
    };
    const statistics = result.elements?.[0]?.totalShareStatistics || {};
    return {
      status: "configured",
      data: Object.entries(statistics).map(([name, value]) => ({
        name,
        values: [{ value }],
      })),
    };
  } catch {
    return { status: "error", message: "LinkedIn read-only analytics request failed; no posts were attempted." };
  }
}

async function businessProfilePerformance() {
  const token = (process.env.GOOGLE_GBP_ACCESS_TOKEN || "").trim();
  const rawLocation = (process.env.GOOGLE_GBP_LOCATION_ID || "").trim();
  if (!token || !rawLocation) {
    return {
      status: "not_configured",
      message: "Configure GOOGLE_GBP_ACCESS_TOKEN with business.manage access and GOOGLE_GBP_LOCATION_ID; the Business Profile Performance API must be enabled for the authorized account.",
    };
  }
  try {
    const locationId = rawLocation.replace(/^locations\//, "");
    const url = new URL(`https://businessprofileperformance.googleapis.com/v1/locations/${encodeURIComponent(locationId)}:fetchMultiDailyMetricsTimeSeries`);
    const start = new Date();
    start.setUTCDate(start.getUTCDate() - 31);
    const end = new Date();
    end.setUTCDate(end.getUTCDate() - 4);
    const addDate = (prefix: string, value: Date) => {
      url.searchParams.set(`${prefix}.year`, String(value.getUTCFullYear()));
      url.searchParams.set(`${prefix}.month`, String(value.getUTCMonth() + 1));
      url.searchParams.set(`${prefix}.day`, String(value.getUTCDate()));
    };
    addDate("dailyRange.startDate", start);
    addDate("dailyRange.endDate", end);
    for (const metric of [
      "BUSINESS_IMPRESSIONS_DESKTOP_MAPS",
      "BUSINESS_IMPRESSIONS_MOBILE_MAPS",
      "BUSINESS_IMPRESSIONS_DESKTOP_SEARCH",
      "BUSINESS_IMPRESSIONS_MOBILE_SEARCH",
      "WEBSITE_CLICKS",
      "CALL_CLICKS",
      "BUSINESS_DIRECTION_REQUESTS",
    ]) url.searchParams.append("dailyMetrics", metric);
    const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) return { status: "error", message: `Business Profile Performance API HTTP ${response.status}; check token, location access, API enablement, and scope.` };
    const result = await response.json() as {
      multiDailyMetricTimeSeries?: Array<{
        dailyMetric?: string;
        timeSeries?: { datedValues?: Array<{ value?: string }> };
      }>;
    };
    return {
      status: "configured",
      data: (result.multiDailyMetricTimeSeries || []).map((series) => ({
        name: series.dailyMetric || "Business Profile metric",
        values: [{
          value: (series.timeSeries?.datedValues || []).reduce(
            (total, day) => total + Number(day.value || 0),
            0,
          ),
        }],
      })),
    };
  } catch {
    return { status: "error", message: "Business Profile Performance request failed; verify server network and Google API configuration." };
  }
}

async function whatsappAnalytics() {
  const tokenSet = Boolean((process.env.WHATSAPP_ACCESS_TOKEN || process.env.META_SYSTEM_USER_TOKEN || "").trim());
  const phoneIdSet = Boolean((process.env.WHATSAPP_PHONE_NUMBER_ID || "").trim());
  try {
    const totalChats = await (prisma as any).chatLead.count({ where: { channel: "whatsapp" } });
    const humanRequested = await (prisma as any).chatLead.count({
      where: { channel: "whatsapp", status: "human_requested" },
    });
    return {
      status: tokenSet && phoneIdSet ? "configured" : "partial",
      message:
        tokenSet && phoneIdSet
          ? "WhatsApp Cloud API & webhook active for reports and auto-replies."
          : "Set WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN (or META_SYSTEM_USER_TOKEN) on Vercel.",
      data: [
        { name: "WhatsApp Conversations", values: [{ value: totalChats }] },
        { name: "Awaiting Human Agent", values: [{ value: humanRequested }] },
        { name: "Webhook Endpoint", values: [{ value: "/api/whatsapp-webhook" }] },
      ],
    };
  } catch {
    return {
      status: tokenSet && phoneIdSet ? "configured" : "not_configured",
      message: "WhatsApp Cloud API status ready; database chat count unavailable.",
      data: [],
    };
  }
}

export default async function handler(req: any, res: any) {
  setCorsHeaders(res);
  if (req.method !== "GET") return sendJson(res, 405, { error: "Method not allowed." });
  if (!isAuthorized(req)) return sendJson(res, 401, { error: "Authentication required." });
  res.setHeader("Cache-Control", "private, no-store");
  const token = (process.env.FACEBOOK_PAGE_ACCESS_TOKEN || process.env.META_SYSTEM_USER_TOKEN || "").trim();
  const [gsc, facebook, instagram, linkedin, businessProfile, whatsapp, workflowRuns] = await Promise.all([
    searchConsole(),
    metaInsights((process.env.FACEBOOK_PAGE_ID || "").trim(), token, ["page_impressions", "page_post_engagements"]),
    metaInsights((process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID || "").trim(), (process.env.INSTAGRAM_ACCESS_TOKEN || token).trim(), ["reach", "profile_views"]),
    linkedinAnalytics(),
    businessProfilePerformance(),
    whatsappAnalytics(),
    githubWorkflowRuns(),
  ]);
  return sendJson(res, 200, {
    checkedAt: new Date().toISOString(),
    searchConsole: gsc,
    facebookOrganic: facebook,
    instagramOrganic: instagram,
    linkedInReadOnly: linkedin,
    businessProfile,
    whatsapp,
    workflowRuns,
  });
}
